
import sys
from pathlib import Path
import numpy as np

BACKEND = Path(__file__).resolve().parent
MOBILE_APP = BACKEND.parent
WORKFLOW = MOBILE_APP / "Palm_Workflow"

sys.path.insert(
    0,
    str(WORKFLOW / "12_Code" / "app")
)

import palm_infer as P

P.EXP_DIR = WORKFLOW / "outputs" / "core4"
MODEL_NAME = "DINOv2-small + linear (best model)"

print("Loading trained DINOv2 model...")
model = P.load_model(MODEL_NAME)

image_path = (
    MOBILE_APP
    / "DQ-PalmNet-App"
    / "assets"
    / "images"
    / "black-scorch-sample.jpg"
)

if not image_path.is_file():
    raise FileNotFoundError(
        f"Test image not found: {image_path}"
    )

image = P.open_image(image_path)
rgb, enhanced = P.prepare(image)

#prediction: 
probabilities = P.predict(model, [enhanced])[0]

predicted_index = int(np.argmax(probabilities))
predicted_class = model.classes[predicted_index]
confidence = float(probabilities[predicted_index])

print("\n--- DINOv2 Prediction ---")
print("Image:", image_path.name)
print("Predicted class:", predicted_class)
print("Confidence:", f"{confidence * 100:.2f}%")

print("\nAll class probabilities:")
for name, probability in zip(
    model.classes, probabilities
):
    print(f"  {name}: {probability * 100:.2f}%")
