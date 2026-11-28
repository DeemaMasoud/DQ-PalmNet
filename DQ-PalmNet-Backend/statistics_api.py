
import sqlite3

from fastapi import APIRouter, Depends

from admin_auth import require_admin
from history_store import DATABASE, initialize_history


router = APIRouter(
    prefix="/statistics",
    tags=["Model Statistics"],
    dependencies=[Depends(require_admin)],
)

CLASSES = {
    "black_scorch": "Black Scorch",
    "white_scale": "White Scale",
    "dubas_infestation": "Dubas Infestation",
    "healthy": "Healthy",
}


@router.get("")
def get_statistics():
    initialize_history()

    with sqlite3.connect(DATABASE) as db:
        total, average = db.execute(
            """
            SELECT COUNT(*), AVG(confidence)
            FROM predictions
            """
        ).fetchone()

        class_rows = db.execute(
            """
            SELECT class_key, COUNT(*)
            FROM predictions
            GROUP BY class_key
            """
        ).fetchall()

        user_rows = db.execute(
            """
            SELECT user_type, COUNT(*)
            FROM predictions
            GROUP BY user_type
            """
        ).fetchall()

    class_counts = {
        key: 0 for key in CLASSES
    }

    for class_key, count in class_rows:
        if class_key in class_counts:
            class_counts[class_key] = count

    user_counts = {
        "User": 0,
        "Admin": 0,
    }

    for user_type, count in user_rows:
        if user_type in user_counts:
            user_counts[user_type] = count

    return {
        "total_scans": total,
        "average_confidence": (
            round(average, 2)
            if average is not None
            else None
        ),
        "accuracy": 96.3,
        "accuracy_note": (
            "Locked-test accuracy of DINOv2-small + linear "
            "in Experiment 2: 130 correct out of 135 images."
        ),
        "class_counts": [
            {
                "key": key,
                "name": name,
                "count": class_counts[key],
                "percentage": (
                    round(class_counts[key] / total * 100, 2)
                    if total > 0
                    else 0
                ),
            }
            for key, name in CLASSES.items()
        ],
        "user_counts": user_counts,
    }
