
from typing import Callable

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.security import decode_access_token


bearer_scheme = HTTPBearer(auto_error=False)


def get_authenticated_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):
    """
    Authenticate the user using the JWT token.

    This dependency does not enforce mandatory password changes.
    Use it only for authentication-related endpoints such as:
    - /auth/me
    - /auth/change-password
    """

    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired authentication token.",
        headers={"WWW-Authenticate": "Bearer"}
    )

    if credentials is None:
        raise unauthorized

    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub"))

    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise unauthorized

    user = db.execute(
        text("""
            SELECT
                user_id,
                email,
                role,
                student_id,
                faculty_id,
                is_active,
                must_change_password
            FROM users
            WHERE user_id = :user_id
        """),
        {"user_id": user_id}
    ).mappings().first()

    if not user or user["is_active"] is False:
        raise unauthorized

    if payload.get("role") != user["role"]:
        raise unauthorized

    return dict(user)


def get_current_user(
    current_user: dict = Depends(get_authenticated_user)
):
    """
    Authenticate the user and enforce mandatory password change.

    Temporary-password users cannot access protected API endpoints.
    """

    if current_user["must_change_password"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "message": (
                    "You must change your temporary password "
                    "before accessing this resource."
                ),
                "code": "PASSWORD_CHANGE_REQUIRED"
            }
        )

    return current_user


def require_roles(*allowed_roles: str) -> Callable:
    """
    Authenticate the user, enforce password change,
    and verify the user's permitted role.
    """

    def role_checker(
        current_user: dict = Depends(get_current_user)
    ):
        if current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource."
            )

        return current_user

    return role_checker
