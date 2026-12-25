
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)


# --------------------------------------------------
# SCHEMAS
# --------------------------------------------------

NotificationType = Literal[
    "General",
    "Academic",
    "Examination",
    "Attendance",
    "Event",
    "Urgent"
]

UserRole = Literal["Student", "Faculty", "Admin"]


class NotificationCreate(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    message: str = Field(min_length=3)
    notification_type: NotificationType = "General"
    target_roles: list[UserRole] | None = None


# --------------------------------------------------
# USER NOTIFICATIONS
# --------------------------------------------------

@router.get("/me")
def get_my_notifications(
    unread_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("Student", "Faculty", "Admin")
    )
):
    user_id = current_user.get("user_id")

    query = """
        SELECT
            notification_id,
            title,
            message,
            notification_type,
            is_read,
            created_at
        FROM notifications
        WHERE user_id = :user_id
    """

    params = {"user_id": user_id}

    if unread_only:
        query += " AND is_read = FALSE"

    query += " ORDER BY created_at DESC, notification_id DESC"

    rows = db.execute(
        text(query),
        params
    ).mappings().all()

    notifications = [dict(row) for row in rows]

    unread_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM notifications
            WHERE user_id = :user_id
              AND is_read = FALSE
        """),
        {"user_id": user_id}
    ).scalar()

    return {
        "total_notifications": len(notifications),
        "unread_count": unread_count or 0,
        "notifications": notifications
    }


# --------------------------------------------------
# MARK ONE NOTIFICATION AS READ
# --------------------------------------------------

@router.patch("/{notification_id}/read")
def mark_notification_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("Student", "Faculty", "Admin")
    )
):
    user_id = current_user.get("user_id")

    result = db.execute(
        text("""
            UPDATE notifications
            SET is_read = TRUE
            WHERE notification_id = :notification_id
              AND user_id = :user_id
            RETURNING notification_id, is_read
        """),
        {
            "notification_id": notification_id,
            "user_id": user_id
        }
    ).mappings().first()

    if not result:
        db.rollback()
        raise HTTPException(
            status_code=404,
            detail="Notification not found."
        )

    db.commit()

    return {
        "message": "Notification marked as read.",
        "notification_id": result["notification_id"],
        "is_read": result["is_read"]
    }


# --------------------------------------------------
# MARK ALL NOTIFICATIONS AS READ
# --------------------------------------------------

@router.patch("/read-all")
def mark_all_notifications_as_read(
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("Student", "Faculty", "Admin")
    )
):
    user_id = current_user.get("user_id")

    result = db.execute(
        text("""
            UPDATE notifications
            SET is_read = TRUE
            WHERE user_id = :user_id
              AND is_read = FALSE
        """),
        {"user_id": user_id}
    )

    db.commit()

    return {
        "message": "All notifications marked as read.",
        "updated_count": result.rowcount
    }


# --------------------------------------------------
# ADMIN: CREATE AND BROADCAST NOTIFICATION
# --------------------------------------------------

@router.post("/")
def create_notification(
    payload: NotificationCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    title = payload.title.strip()
    message = payload.message.strip()

    if not title or not message:
        raise HTTPException(
            status_code=422,
            detail="Title and message cannot be empty."
        )

    target_roles = payload.target_roles

    if target_roles is not None:
        target_roles = list(dict.fromkeys(target_roles))

        if not target_roles:
            raise HTTPException(
                status_code=422,
                detail="Select at least one target role or leave it empty for all roles."
            )

    if target_roles is None:
        recipients = db.execute(
            text("""
                SELECT user_id
                FROM users
                WHERE is_active = TRUE
                ORDER BY user_id
            """)
        ).scalars().all()
    else:
        recipients = db.execute(
            text("""
                SELECT user_id
                FROM users
                WHERE is_active = TRUE
                  AND role = ANY(:target_roles)
                ORDER BY user_id
            """),
            {"target_roles": target_roles}
        ).scalars().all()

    if not recipients:
        raise HTTPException(
            status_code=404,
            detail="No active users found for the selected audience."
        )

    db.execute(
        text("""
            INSERT INTO notifications (
                user_id,
                title,
                message,
                notification_type
            )
            VALUES (
                :user_id,
                :title,
                :message,
                :notification_type
            )
        """),
        [
            {
                "user_id": user_id,
                "title": title,
                "message": message,
                "notification_type": payload.notification_type
            }
            for user_id in recipients
        ]
    )

    db.commit()

    return {
        "message": "Notification published successfully.",
        "title": title,
        "notification_type": payload.notification_type,
        "target_roles": target_roles if target_roles else "All roles",
        "recipients_count": len(recipients)
    }


# --------------------------------------------------
# ADMIN: VIEW NOTIFICATION HISTORY
# --------------------------------------------------

@router.get("/admin/history")
def get_notification_history(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    rows = db.execute(
        text("""
            SELECT
                title,
                message,
                notification_type,
                created_at,
                COUNT(*) AS recipients_count,
                COUNT(*) FILTER (WHERE is_read = TRUE) AS read_count,
                COUNT(*) FILTER (WHERE is_read = FALSE) AS unread_count
            FROM notifications
            GROUP BY
                title,
                message,
                notification_type,
                created_at
            ORDER BY created_at DESC
            LIMIT :limit
        """),
        {"limit": limit}
    ).mappings().all()

    return {
        "total": len(rows),
        "notifications": [dict(row) for row in rows]
    }
