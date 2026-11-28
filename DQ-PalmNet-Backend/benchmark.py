
import sys
import time
from pathlib import Path

import numpy as np
import torch

BACKEND = Path(__file__).resolve().parent
WORKFLOW = BACKEND.parent / "Palm_Workflow"

sys.path.insert(
    0,
    str(WORKFLOW / "12_Code" / "app")
)

import palm_infer as P

P.EXP_DIR = WORKFLOW / "outputs" / "core4"

MODEL_NAME = "DINOv2-small + linear (best model)"

IMAGE_PATH = (
    BACKEND.parent
    / "DQ-PalmNet-App"
    / "assets"
    / "images"
    / "black-scorch-sample.jpg"
)

if not IMAGE_PATH.is_file():
    raise FileNotFoundError(IMAGE_PATH)

print("Loading model...")
start = time.perf_counter()

model = P.load_model(MODEL_NAME)

load_time = time.perf_counter() - start
print(f"Model loading: {load_time:.3f} seconds")

print("\nPreparing test image...")
image = P.open_image(IMAGE_PATH)

_, warmup_image = P.prepare(image)

with torch.no_grad():
    P.predict(model, [warmup_image])

print("Warm-up completed.\n")

preprocessing_times = []
inference_times = []

for i in range(5):
    start = time.perf_counter()

    _, enhanced = P.prepare(image)

    preprocessing_time = time.perf_counter() - start

    start = time.perf_counter()

    probabilities = P.predict(model, [enhanced])[0]

    inference_time = time.perf_counter() - start

    preprocessing_times.append(preprocessing_time)
    inference_times.append(inference_time)

    index = int(np.argmax(probabilities))

    print(
        f"Run {i + 1}: "
        f"preprocessing={preprocessing_time:.3f}s, "
        f"inference={inference_time:.3f}s, "
        f"total={preprocessing_time + inference_time:.3f}s, "
        f"class={model.classes[index]}"
    )

avg_preprocessing = np.mean(preprocessing_times)
avg_inference = np.mean(inference_times)

print("\n====== PERFORMANCE SUMMARY ======")
print(f"Device: {P.DEVICE}")
print(f"Model loading: {load_time:.3f} seconds")
print(f"Average preprocessing: {avg_preprocessing:.3f} seconds")
print(f"Average inference: {avg_inference:.3f} seconds")
print(
    f"Average processing total: "
    f"{avg_preprocessing + avg_inference:.3f} seconds"
)
print("=================================")
