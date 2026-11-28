
import getpass
import hashlib
import hmac
import os
import secrets
import sqlite3
import sys
import time
from pathlib import Path

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/auth", tags=["Admin Authentication"])

DATABASE = Path(__file__).resolve().parent / "admin_auth.db"
ADMIN_EMAIL = "admin@dq-palmnet.local"

ITERATIONS = 600_000
SESSION_SECONDS = 8 * 60 * 60
MAX_ATTEMPTS = 5
LOCK_SECONDS = 5 * 60


def connect():
    connection = sqlite3.connect(DATABASE, timeout=10)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with connect() as db:
        db.execute("""
            CREATE TABLE IF NOT EXISTS admins (
                email TEXT PRIMARY KEY,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                failed_attempts INTEGER NOT NULL DEFAULT 0,
                locked_until INTEGER NOT NULL DEFAULT 0
            )
        """)

        db.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                token_hash TEXT PRIMARY KEY,
                email TEXT NOT NULL,
                expires_at INTEGER NOT NULL
            )
        """)


def hash_password(password, salt):
    result = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        bytes.fromhex(salt),
        ITERATIONS,
    )
    return result.hex()


def validate_password(password):
    if len(password) < 12:
        raise ValueError(
            "Password must have at least 12 characters."
        )

    checks = [
        any(c.islower() for c in password),
        any(c.isupper() for c in password),
        any(c.isdigit() for c in password),
        any(not c.isalnum() for c in password),
    ]

    if not all(checks):
        raise ValueError(
            "Use uppercase, lowercase, numbers, "
            "and a special character."
        )


def create_admin():
    initialize_database()

    with connect() as db:
        existing = db.execute(
            "SELECT email FROM admins WHERE email = ?",
            (ADMIN_EMAIL,),
        ).fetchone()

    if existing:
        print("Administrator already exists.")
        print("Account was not changed.")
        return

    print(f"Creating administrator: {ADMIN_EMAIL}")

    password = getpass.getpass("Password: ")
    confirmation = getpass.getpass("Confirm password: ")

    if password != confirmation:
        raise ValueError("Passwords do not match.")

    validate_password(password)

    salt = secrets.token_hex(32)
    password_hash = hash_password(password, salt)

    with connect() as db:
        db.execute(
            """
            INSERT INTO admins (
                email, password_hash, salt
            )
            VALUES (?, ?, ?)
            """,
            (ADMIN_EMAIL, password_hash, salt),
        )

    print("Administrator created successfully.")


def token_digest(token):
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


class LoginRequest(BaseModel):
    email: str
    password: str

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

def require_admin(
    authorization: str | None = Header(default=None),
):
    if not authorization:
        raise HTTPException(401, "Authentication required.")

    scheme, separator, token = authorization.partition(" ")

    if (
        not separator
        or scheme.lower() != "bearer"
        or not token
    ):
        raise HTTPException(401, "Invalid authentication header.")

    now = int(time.time())

    with connect() as db:
        session = db.execute(
            """
            SELECT email, expires_at
            FROM sessions
            WHERE token_hash = ?
            """,
            (token_digest(token),),
        ).fetchone()

    if not session or session["expires_at"] <= now:
        raise HTTPException(
            401,
            "Session expired. Please log in again.",
        )

    return session["email"]


@router.post("/login")
def login(credentials: LoginRequest):
    initialize_database()

    email = credentials.email.strip().lower()
    now = int(time.time())

    with connect() as db:
        admin = db.execute(
            "SELECT * FROM admins WHERE email = ?",
            (ADMIN_EMAIL,),
        ).fetchone()

        if not admin:
            raise HTTPException(
                503,
                "Administrator account is not configured.",
            )

        if admin["locked_until"] > now:
            raise HTTPException(
                429,
                "Too many attempts. Try again in five minutes.",
            )

        password_matches = hmac.compare_digest(
            hash_password(credentials.password, admin["salt"]),
            admin["password_hash"],
        )

        if email != ADMIN_EMAIL or not password_matches:
            attempts = admin["failed_attempts"] + 1
            locked_until = (
                now + LOCK_SECONDS
                if attempts >= MAX_ATTEMPTS
                else 0
            )

            db.execute(
                """
                UPDATE admins
                SET failed_attempts = ?,
                    locked_until = ?
                WHERE email = ?
                """,
                (attempts, locked_until, ADMIN_EMAIL),
            )

            raise HTTPException(
                401,
                "Incorrect admin email or password.",
            )

        db.execute(
            """
            UPDATE admins
            SET failed_attempts = 0,
                locked_until = 0
            WHERE email = ?
            """,
            (ADMIN_EMAIL,),
        )

        token = secrets.token_urlsafe(48)
        expires_at = now + SESSION_SECONDS

        db.execute(
            """
            INSERT INTO sessions (
                token_hash, email, expires_at
            )
            VALUES (?, ?, ?)
            """,
            (token_digest(token), ADMIN_EMAIL, expires_at),
        )

        db.execute(
            "DELETE FROM sessions WHERE expires_at <= ?",
            (now,),
        )

    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": SESSION_SECONDS,
        "email": ADMIN_EMAIL,
    }


@router.get("/me")
def current_admin(email: str = Depends(require_admin)):
    return {
        "email": email,
        "role": "admin",
    }


@router.post("/logout")
def logout(
    authorization: str | None = Header(default=None),
    email: str = Depends(require_admin),
):
    token = authorization.split(" ", 1)[1]

    with connect() as db:
        db.execute(
            "DELETE FROM sessions WHERE token_hash = ?",
            (token_digest(token),),
        )

    return {"message": "Logged out successfully."}


initialize_database()


if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "init":
        create_admin()
    else:
        print("Usage: python admin_auth.py init")


@router.post("/change-password")
def change_password(
    request: ChangePasswordRequest,
    email: str = Depends(require_admin),
):
    if request.current_password == request.new_password:
        raise HTTPException(
            status_code=400,
            detail="Your new password must be different from your current password.",
        )

    try:
        validate_password(request.new_password)
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

    with connect() as db:
        admin = db.execute(
            """
            SELECT password_hash, salt
            FROM admins
            WHERE email = ?
            """,
            (email,),
        ).fetchone()

        if not admin:
            raise HTTPException(
                status_code=404,
                detail="Administrator account not found.",
            )

        current_hash = hash_password(
            request.current_password,
            admin["salt"],
        )

        if not hmac.compare_digest(
            current_hash,
            admin["password_hash"],
        ):
            raise HTTPException(
                status_code=401,
                detail="Current password is incorrect.",
            )

        new_salt = secrets.token_hex(32)

        new_hash = hash_password(
            request.new_password,
            new_salt,
        )

        db.execute(
            """
            UPDATE admins
            SET password_hash = ?,
                salt = ?,
                failed_attempts = 0,
                locked_until = 0
            WHERE email = ?
            """,
            (new_hash, new_salt, email),
        )
        db.execute(
            "DELETE FROM sessions WHERE email = ?",
            (email,),
        )

    return {
        "message": "Password updated successfully. Please log in again.",
    }
