
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.core.security import (
    verify_password,
    create_access_token,
    hash_password,
    hash_activation_token
)

from app.core.dependencies import get_authenticated_user


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# --------------------------------------------------
# Request Schemas
# --------------------------------------------------

class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class ActivateAccountRequest(BaseModel):
    token: str = Field(min_length=20, max_length=256)
    password: str = Field(min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


# --------------------------------------------------
# Login
# --------------------------------------------------

@router.post("/login")
def login(
    credentials: LoginRequest,
    db: Session = Depends(get_db)
):
    user = db.execute(
        text("""
            SELECT
                user_id,
                email,
                password_hash,
                role,
                student_id,
                faculty_id,
                is_active,
                must_change_password
            FROM users
            WHERE LOWER(email) = LOWER(:email)
        """),
        {"email": str(credentials.email)}
    ).mappings().first()

    invalid_login = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Incorrect email or password."
    )

    if not user:
        raise invalid_login

    if not user["is_active"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is inactive. Contact the administrator."
        )

    if not verify_password(
        credentials.password,
        user["password_hash"]
    ):
        raise invalid_login

    access_token = create_access_token(
        user_id=user["user_id"],
        role=user["role"]
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "role": user["role"],
            "student_id": user["student_id"],
            "faculty_id": user["faculty_id"],
            "must_change_password": user["must_change_password"]
        }
    }


# --------------------------------------------------
# Activate Account
# --------------------------------------------------

@router.post("/activate")
def activate_account(
    data: ActivateAccountRequest,
    db: Session = Depends(get_db)
):
    token_hash = hash_activation_token(data.token)

    try:
        result = db.execute(
            text("""
                UPDATE users
                SET
                    password_hash = :password_hash,
                    is_active = TRUE,
                    must_change_password = FALSE,
                    activation_token_hash = NULL,
                    activation_expires_at = NULL
                WHERE activation_token_hash = :token_hash
                  AND activation_expires_at > CURRENT_TIMESTAMP
                  AND is_active = FALSE
                RETURNING user_id, email, role
            """),
            {
                "password_hash": hash_password(data.password),
                "token_hash": token_hash
            }
        ).mappings().first()

        if not result:
            db.rollback()

            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid, expired, or already used activation token."
            )

        db.commit()

        return {
            "message": "Account activated successfully. You can now log in.",
            "email": result["email"],
            "role": result["role"]
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# Change Password
# --------------------------------------------------

@router.post("/change-password")
def change_password(
    data: ChangePasswordRequest,
    current_user: dict = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    if data.current_password == data.new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from the current password."
        )

    try:
        user = db.execute(
            text("""
                SELECT
                    user_id,
                    password_hash,
                    must_change_password
                FROM users
                WHERE user_id = :user_id
                  AND is_active = TRUE
                FOR UPDATE
            """),
            {"user_id": current_user["user_id"]}
        ).mappings().first()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User account not found."
            )

        if not verify_password(
            data.current_password,
            user["password_hash"]
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect."
            )

        db.execute(
            text("""
                UPDATE users
                SET
                    password_hash = :password_hash,
                    must_change_password = FALSE
                WHERE user_id = :user_id
            """),
            {
                "password_hash": hash_password(data.new_password),
                "user_id": current_user["user_id"]
            }
        )

        db.commit()

        return {
            "message": "Password changed successfully.",
            "must_change_password": False
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# Get Logged-in User
# --------------------------------------------------

@router.get("/me")
def get_logged_in_user(
    current_user: dict = Depends(get_authenticated_user),
    db: Session = Depends(get_db)
):
    user = db.execute(
        text("""
            SELECT
                user_id,
                email,
                role,
                student_id,
                faculty_id,
                must_change_password
            FROM users
            WHERE user_id = :user_id
              AND is_active = TRUE
        """),
        {"user_id": current_user["user_id"]}
    ).mappings().first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User account not found."
        )

    return dict(user)
