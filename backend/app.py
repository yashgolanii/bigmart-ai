import os
import io
import sys
import time
import uuid
import logging
from pathlib import Path
from typing import List, Optional
import cv2

import numpy as np
import torch
from PIL import Image
from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Add the current directory to sys.path so the unpickler can find the copied models/ and utils/ modules
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

# Import YOLOv5 utilities from the local copies
from utils.utils import non_max_suppression, scale_coords, check_img_size
from utils.datasets import letterbox

# ============================================================
# Configuration
# ============================================================
MODEL_PATH = os.environ.get(
    "MODEL_PATH",
    str(Path(__file__).parent / "model" / "last_yolov5s_results.pt")
)
CONFIDENCE_THRESHOLD = float(os.environ.get("CONF_THRESHOLD", "0.15"))  # Lowered from 0.25 to catch more objects
IOU_THRESHOLD = float(os.environ.get("IOU_THRESHOLD", "0.60"))        # Increased to 0.60 to allow dense/overlapping products
IMG_SIZE = int(os.environ.get("IMG_SIZE", "1280"))                    # Doubled from 640 to 1280 to see small products
MAX_DETECTIONS = int(os.environ.get("MAX_DETECTIONS", "500"))         # Raised from 100 to 500 for full shelves

# ============================================================
# Logging
# ============================================================
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("bigmart-api")

# ============================================================
# Response Models
# ============================================================
class Detection(BaseModel):
    label: str
    confidence: float
    bbox: List[float]  # [x1, y1, x2, y2] in pixel coordinates
    bbox_normalized: List[float]  # [x1, y1, x2, y2] normalized 0-1
    area: float

class DetectionResponse(BaseModel):
    success: bool
    scan_id: str
    inference_time_ms: float
    image_width: int
    image_height: int
    model_name: str
    confidence_threshold: float
    total_detections: int
    detections: List[Detection]
    summary: dict

# ============================================================
# App Setup
# ============================================================
app = FastAPI(
    title="Big Mart AI — Detection API",
    description="YOLOv5 retail item detection for shelf analysis",
    version="1.0.0",
)

allowed_origins = os.environ.get("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if "*" in allowed_origins else allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# Model Loading
# ============================================================
model = None
device = torch.device("cpu")
names = []

def load_model():
    """Load the YOLOv5 model at startup using direct torch.load."""
    global model, names
    logger.info(f"Loading standalone YOLOv5 model from: {MODEL_PATH}")

    if not os.path.exists(MODEL_PATH):
        logger.error(f"Model file not found: {MODEL_PATH}")
        raise FileNotFoundError(f"Model file not found: {MODEL_PATH}")

    try:
        # Load directly
        ckpt = torch.load(MODEL_PATH, map_location=device, weights_only=False)
        model = ckpt['model'].float().eval()
        
        if hasattr(model, 'module'):
            names = model.module.names if hasattr(model.module, 'names') else ['object']
        else:
            names = model.names if hasattr(model, 'names') else ['object']
            
        logger.info(f"Model loaded successfully. Classes: {names}")
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        model = None

@app.on_event("startup")
async def startup_event():
    load_model()

# ============================================================
# Endpoints
# ============================================================

@app.get("/health")
async def health_check():
    return {
        "status": "healthy" if model is not None else "degraded",
        "model_loaded": model is not None,
        "model_path": MODEL_PATH,
        "confidence_threshold": CONFIDENCE_THRESHOLD,
    }

import torchvision

@app.post("/detect", response_model=DetectionResponse)
async def detect_objects(
    file: UploadFile = File(...),
    confidence: Optional[float] = Query(None, ge=0.1, le=1.0),
):
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded.")

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image.")

    try:
        from sahi.slicing import slice_image

        # Read image
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        img_bgr = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        im0_shape = img_bgr.shape
        img_height, img_width = im0_shape[0], im0_shape[1]

        # Use SAHI to slice the image into 640x640 regions with 20% overlap
        slice_result = slice_image(
            image=img_bgr,
            slice_height=640,
            slice_width=640,
            overlap_height_ratio=0.2,
            overlap_width_ratio=0.2
        )

        conf_thresh = confidence if confidence is not None else CONFIDENCE_THRESHOLD

        start_time = time.time()
        
        all_boxes = []
        all_scores = []
        all_classes = []

        # Run inference on each slice
        for image_slice in slice_result.images:
            slice_bgr = image_slice.image
            x_offset, y_offset, _, _ = image_slice.starting_pixel
            
            # Preprocess (letterbox)
            imgsz = check_img_size(IMG_SIZE, s=model.model[-1].stride.max() if hasattr(model, 'model') else 32)
            img = letterbox(slice_bgr, new_shape=imgsz)[0]
            img = img[:, :, ::-1].transpose(2, 0, 1)  # BGR to RGB
            img = np.ascontiguousarray(img)

            img_tensor = torch.from_numpy(img).to(device).float() / 255.0
            if img_tensor.ndimension() == 3:
                img_tensor = img_tensor.unsqueeze(0)

            with torch.no_grad():
                pred = model(img_tensor, augment=False)[0]
                pred = non_max_suppression(pred, conf_thresh, IOU_THRESHOLD, classes=None, agnostic=False)

            det = pred[0]
            if det is not None and len(det):
                det[:, :4] = scale_coords(img_tensor.shape[2:], det[:, :4], slice_bgr.shape).round()
                
                for *xyxy, conf_val, cls in det:
                    x1, y1, x2, y2 = [float(coord) for coord in xyxy]
                    
                    # Shift coordinates globally
                    global_x1 = x1 + x_offset
                    global_y1 = y1 + y_offset
                    global_x2 = x2 + x_offset
                    global_y2 = y2 + y_offset
                    
                    all_boxes.append([global_x1, global_y1, global_x2, global_y2])
                    all_scores.append(float(conf_val))
                    all_classes.append(int(cls))

        # Global Non-Maximum Suppression (to remove duplicates from overlapping tiles)
        detections = []
        if len(all_boxes) > 0:
            boxes_tensor = torch.tensor(all_boxes, dtype=torch.float32)
            scores_tensor = torch.tensor(all_scores, dtype=torch.float32)
            
            # Use torchvision NMS directly for the merged global boxes
            keep_indices = torchvision.ops.nms(boxes_tensor, scores_tensor, iou_threshold=IOU_THRESHOLD)
            
            for idx in keep_indices:
                x1, y1, x2, y2 = all_boxes[idx]
                score = all_scores[idx]
                cls_idx = all_classes[idx]
                
                # Make sure bounds are within the full image
                x1, y1 = max(0.0, x1), max(0.0, y1)
                x2, y2 = min(float(img_width), x2), min(float(img_height), y2)
                area = round((x2 - x1) * (y2 - y1), 1)
                
                label = names[cls_idx] if cls_idx < len(names) else str(cls_idx)

                detections.append(Detection(
                    label=label,
                    confidence=round(score, 4),
                    bbox=[round(x1, 1), round(y1, 1), round(x2, 1), round(y2, 1)],
                    bbox_normalized=[
                        round(x1 / img_width, 4),
                        round(y1 / img_height, 4),
                        round(x2 / img_width, 4),
                        round(y2 / img_height, 4),
                    ],
                    area=area,
                ))

        inference_time_ms = round((time.time() - start_time) * 1000, 2)

        # Build summary
        detections.sort(key=lambda d: d.confidence, reverse=True)
        label_counts = {}
        for d in detections:
            label_counts[d.label] = label_counts.get(d.label, 0) + 1

        summary = {
            "total_items": len(detections),
            "label_counts": label_counts,
            "avg_confidence": round(sum(d.confidence for d in detections) / len(detections), 3) if detections else 0,
        }

        scan_id = f"SCAN-{uuid.uuid4().hex[:8].upper()}"

        return DetectionResponse(
            success=True,
            scan_id=scan_id,
            inference_time_ms=inference_time_ms,
            image_width=img_width,
            image_height=img_height,
            model_name="YOLOv5s-retail-SAHI",
            confidence_threshold=conf_thresh,
            total_detections=len(detections),
            detections=detections,
            summary=summary,
        )

    except Exception as e:
        logger.error(f"Detection failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Detection failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run("app:app", host="0.0.0.0", port=port, reload=False)

