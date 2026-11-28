
import sys
from pathlib import Path
from contextlib import asynccontextmanager

import numpy as np

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Depends,
)

from fastapi.concurrency import run_in_threadpool

from admin_auth import (
    router as admin_auth_router,
    require_admin,
)

from history_store import (
    router as history_router,
    save_prediction,
)
from statistics_api import router as statistics_router

BACKEND = Path(__file__).resolve().parent
WORKFLOW = BACKEND.parent / "Palm_Workflow"

sys.path.insert(
    0,
    str(WORKFLOW / "12_Code" / "app")
)

import palm_infer as P

P.EXP_DIR = WORKFLOW / "outputs" / "core4"

MODEL_NAME = "DINOv2-small + linear (best model)"

model = None

CLASS_NAMES = {
    "black_scorch": "Black Scorch",
    "dubas_infestation": "Dubas Infestation",
    "healthy": "Healthy",
    "white_scale": "White Scale",
}

MAX_IMAGE_BYTES = 10 * 1024 * 1024

ALLOWED_IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    global model

    print("Loading DINOv2 model...")
    model = P.load_model(MODEL_NAME)
    print("DINOv2 model ready!")

    yield

    model = None


app = FastAPI(
    title="DQ-PalmNet API",
    version="1.2.0",
    lifespan=lifespan,
)

app.include_router(admin_auth_router)
app.include_router(history_router)
app.include_router(statistics_router)


@app.get("/")
def home():
    return {
        "message": "DQ-PalmNet backend is running",
        "model": MODEL_NAME,
        "ready": model is not None,
    }


def classify_image(data: bytes):
    image = P.open_image(data)
    _, enhanced = P.prepare(image)

    probabilities = P.predict(model, [enhanced])[0]

    index = int(np.argmax(probabilities))
    class_key = model.classes[index]
    confidence = float(probabilities[index])

    return {
        "class_key": class_key,
        "class_name": CLASS_NAMES[class_key],
        "confidence": round(confidence * 100, 2),
        "probabilities": {
            cls: round(float(prob) * 100, 2)
            for cls, prob in zip(
                model.classes,
                probabilities,
            )
        },
        "model": MODEL_NAME,
    }


async def perform_prediction(
    file: UploadFile,
    user_type: str,
):
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Model is not ready",
        )

    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format",
        )

    data = await file.read(MAX_IMAGE_BYTES + 1)

    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Image exceeds 10 MB",
        )

    if not data:
        raise HTTPException(
            status_code=400,
            detail="Empty image",
        )

    try:
        result = await run_in_threadpool(
            classify_image,
            data,
        )
    except Exception as error:
        print("Prediction error:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to process this image",
        ) from error

    try:
        record_id = await run_in_threadpool(
            save_prediction,
            data,
            file.content_type,
            result,
            user_type,
        )

        result["history_id"] = record_id
    except Exception as error:
        print("History storage error:", repr(error))

        raise HTTPException(
            status_code=500,
            detail="Prediction completed, but saving history failed.",
        ) from error

    return result


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    return await perform_prediction(
        file,
        "User",
    )


@app.post("/predict/admin")
async def predict_admin(
    file: UploadFile = File(...),
    admin: str = Depends(require_admin),
):
    return await perform_prediction(
        file,
        "Admin",
    )
