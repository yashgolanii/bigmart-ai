# ============================================
# Big Mart AI — Backend Dockerfile
# Runs FastAPI + YOLOv5 inference server
# ============================================

FROM python:3.11-slim

# System deps for OpenCV
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1-mesa-glx libglib2.0-0 gcc g++ git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python deps first (cache layer)
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy model and app code
COPY model/ ./model/
COPY app.py .

# Environment
ENV PORT=8000
ENV MODEL_PATH=/app/model/last_yolov5s_results.pt
ENV CONF_THRESHOLD=0.25
ENV IOU_THRESHOLD=0.45

EXPOSE 8000

# Run with uvicorn
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
