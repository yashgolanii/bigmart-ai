from ultralytics import YOLO

def main():
    print("Initializing YOLOv8s Model for SKU-110K Training...")
    # Load a pretrained YOLOv8 small model (recommended tradeoff for speed/accuracy)
    model = YOLO("yolov8s.pt")
    
    # Train the model
    # Note: Ultralytics will automatically execute the 'download' block in SKU-110K.yaml if it doesn't find the dataset
    print("Starting Training (This will download 13.6GB of data first)...")
    results = model.train(
        data="SKU-110K.yaml",
        epochs=50,       # Adjust based on time constraints
        imgsz=640,       # Training resolution
        batch=16,        # Adjust lower if you hit Out Of Memory errors
        device="cpu",    # Set to '0' if you have a CUDA GPU available
        project="bigmart_models",
        name="sku110k_yolov8s",
        exist_ok=True
    )
    
    print("Training complete! Model saved to bigmart_models/sku110k_yolov8s/weights/best.pt")

if __name__ == "__main__":
    main()
