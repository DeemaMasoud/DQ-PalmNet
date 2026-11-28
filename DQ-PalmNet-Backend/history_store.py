
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
)
from pydantic import BaseModel, Field

from admin_auth import require_admin

DATABASE = Path(__file__).resolve().parent / "prediction_history.db"

router = APIRouter(
    prefix="/history",
    tags=["Prediction History"],
    dependencies=[Depends(require_admin)],
)


def connect():
    db = sqlite3.connect(DATABASE, timeout=15)
    db.row_factory = sqlite3.Row
    return db


def initialize_history():
    with connect() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                user_type TEXT NOT NULL,
                class_key TEXT NOT NULL,
                class_name TEXT NOT NULL,
                confidence REAL NOT NULL,
                probabilities TEXT NOT NULL,
                image_bytes BLOB NOT NULL,
                image_type TEXT NOT NULL
            )
        """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_predictions_date
            ON predictions(created_at DESC)
        """)


initialize_history()


def save_prediction(
    image_bytes: bytes,
    image_type: str,
    result: dict,
    user_type: Literal["User", "Admin"],
):
    created_at = datetime.now(timezone.utc).isoformat()

    with connect() as db:
        cursor = db.execute(
            """
            INSERT INTO predictions (
                created_at,
                user_type,
                class_key,
                class_name,
                confidence,
                probabilities,
                image_bytes,
                image_type
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                created_at,
                user_type,
                result["class_key"],
                result["class_name"],
                result["confidence"],
                json.dumps(result["probabilities"]),
                image_bytes,
                image_type,
            ),
        )

        return cursor.lastrowid


def find_prediction(record_id: int):
    with connect() as db:
        row = db.execute(
            """
            SELECT *
            FROM predictions
            WHERE id = ?
            """,
            (record_id,),
        ).fetchone()

    if row is None:
        raise HTTPException(
            status_code=404,
            detail="Prediction not found",
        )

    return row


def serialize_prediction(row, include_probabilities=False):
    result = {
        "id": row["id"],
        "created_at": row["created_at"],
        "user_type": row["user_type"],
        "class_key": row["class_key"],
        "class_name": row["class_name"],
        "confidence": row["confidence"],
    }

    if include_probabilities:
        result["probabilities"] = json.loads(
            row["probabilities"]
        )

    return result


@router.get("")
def list_history(limit: int = 200, offset: int = 0):
    if limit < 1 or limit > 200 or offset < 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid pagination parameters",
        )

    with connect() as db:
        rows = db.execute(
            """
            SELECT
                id,
                created_at,
                user_type,
                class_key,
                class_name,
                confidence
            FROM predictions
            ORDER BY created_at DESC, id DESC
            LIMIT ? OFFSET ?
            """,
            (limit, offset),
        ).fetchall()

    return [
        serialize_prediction(row)
        for row in rows
    ]


@router.get("/{record_id}")
def get_history_record(record_id: int):
    row = find_prediction(record_id)

    return serialize_prediction(
        row,
        include_probabilities=True,
    )


@router.get("/{record_id}/image")
def get_history_image(record_id: int):
    row = find_prediction(record_id)

    return Response(
        content=row["image_bytes"],
        media_type=row["image_type"],
        headers={
            "Cache-Control": "private, no-store",
        },
    )


class DeleteHistoryRequest(BaseModel):
    ids: list[int] = Field(min_length=1, max_length=100)


@router.post("/delete")
def delete_history(request: DeleteHistoryRequest):
    ids = list(set(request.ids))

    if any(record_id <= 0 for record_id in ids):
        raise HTTPException(
            status_code=400,
            detail="Invalid prediction ID",
        )

    placeholders = ",".join("?" for _ in ids)

    with connect() as db:
        cursor = db.execute(
            f"""
            DELETE FROM predictions
            WHERE id IN ({placeholders})
            """,
            ids,
        )

        deleted = cursor.rowcount

    return {
        "deleted": deleted,
        "message": "Selected predictions deleted permanently.",
    }
