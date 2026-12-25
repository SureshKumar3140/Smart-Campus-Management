
from datetime import date, time
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/resource-bookings",
    tags=["Resource Booking"]
)


# --------------------------------------------------
# PYDANTIC SCHEMAS
# --------------------------------------------------

BookingStatus = Literal["Pending", "Approved", "Rejected", "Cancelled"]


class BookingCreate(BaseModel):
    resource_id: int = Field(gt=0)
    booking_date: date
    start_time: time
    end_time: time
    priority: int = Field(default=3, ge=1, le=5)


class BookingStatusUpdate(BaseModel):
    booking_status: Literal["Approved", "Rejected"]


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def get_user_identity(current_user):
    role = current_user.get("role")

    if role == "Student":
        identity_id = current_user.get("student_id")
        if not identity_id:
            raise HTTPException(
                status_code=403,
                detail="No student profile is linked to this account"
            )
        return "student_id", identity_id

    if role == "Faculty":
        identity_id = current_user.get("faculty_id")
        if not identity_id:
            raise HTTPException(
                status_code=403,
                detail="No faculty profile is linked to this account"
            )
        return "faculty_id", identity_id

    raise HTTPException(
        status_code=403,
        detail="Only students and faculty can create bookings"
    )


def get_booking(booking_id, db):
    booking = db.execute(
        text("""
            SELECT booking_id
            FROM resource_bookings
            WHERE booking_id = :booking_id
        """),
        {"booking_id": booking_id}
    ).first()

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )


def booking_details_query():
    return """
        SELECT
            rb.booking_id,
            rb.resource_id,
            r.resource_name,
            r.resource_type,
            r.building_id,
            b.building_name,
            rb.student_id,
            rb.faculty_id,
            CASE
                WHEN rb.student_id IS NOT NULL
                THEN s.first_name || ' ' || COALESCE(s.last_name, '')
                WHEN rb.faculty_id IS NOT NULL
                THEN f.first_name || ' ' || COALESCE(f.last_name, '')
            END AS booked_by,
            CASE
                WHEN rb.student_id IS NOT NULL THEN 'Student'
                WHEN rb.faculty_id IS NOT NULL THEN 'Faculty'
            END AS booked_by_role,
            rb.booking_date,
            rb.start_time,
            rb.end_time,
            rb.priority,
            rb.booking_status
        FROM resource_bookings rb
        JOIN resources r
            ON r.resource_id = rb.resource_id
        LEFT JOIN buildings b
            ON b.building_id = r.building_id
        LEFT JOIN students s
            ON s.student_id = rb.student_id
        LEFT JOIN faculty f
            ON f.faculty_id = rb.faculty_id
    """


# --------------------------------------------------
# STUDENT / FACULTY: AVAILABLE RESOURCES
# --------------------------------------------------

@router.get("/resources")
def get_available_resources(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Student", "Faculty"))
):
    resources = db.execute(
        text("""
            SELECT
                r.resource_id,
                r.resource_name,
                r.resource_type,
                r.description,
                r.building_id,
                b.building_name,
                r.availability_status
            FROM resources r
            LEFT JOIN buildings b
                ON b.building_id = r.building_id
            WHERE r.availability_status = 'Available'
            ORDER BY r.resource_name
        """)
    ).mappings().all()

    return {
        "total_resources": len(resources),
        "resources": [dict(row) for row in resources]
    }


# --------------------------------------------------
# STUDENT / FACULTY: CREATE BOOKING
# --------------------------------------------------

@router.post("/")
def create_booking(
    data: BookingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Student", "Faculty"))
):
    identity_column, identity_id = get_user_identity(current_user)

    if data.booking_date < date.today():
        raise HTTPException(
            status_code=400,
            detail="Booking date cannot be in the past"
        )

    if data.end_time <= data.start_time:
        raise HTTPException(
            status_code=400,
            detail="End time must be later than start time"
        )

    # Lock the resource row to prevent concurrent overlapping bookings.
    resource = db.execute(
        text("""
            SELECT resource_id, availability_status
            FROM resources
            WHERE resource_id = :resource_id
            FOR UPDATE
        """),
        {"resource_id": data.resource_id}
    ).first()

    if not resource:
        raise HTTPException(
            status_code=404,
            detail="Resource not found"
        )

    if resource.availability_status != "Available":
        raise HTTPException(
            status_code=400,
            detail="This resource is currently unavailable"
        )

    # Pending and Approved bookings both reserve their time slots.
    conflict = db.execute(
        text("""
            SELECT booking_id
            FROM resource_bookings
            WHERE resource_id = :resource_id
              AND booking_date = :booking_date
              AND booking_status IN ('Pending', 'Approved')
              AND start_time < :end_time
              AND end_time > :start_time
            LIMIT 1
        """),
        {
            "resource_id": data.resource_id,
            "booking_date": data.booking_date,
            "start_time": data.start_time,
            "end_time": data.end_time
        }
    ).first()

    if conflict:
        raise HTTPException(
            status_code=409,
            detail="This resource is already booked during the selected time slot"
        )

    # The identity column is selected internally from the authenticated role.
    insert_query = f"""
        INSERT INTO resource_bookings (
            resource_id,
            {identity_column},
            booking_date,
            start_time,
            end_time,
            priority,
            booking_status
        )
        VALUES (
            :resource_id,
            :identity_id,
            :booking_date,
            :start_time,
            :end_time,
            :priority,
            'Pending'
        )
        RETURNING booking_id
    """

    result = db.execute(
        text(insert_query),
        {
            "resource_id": data.resource_id,
            "identity_id": identity_id,
            "booking_date": data.booking_date,
            "start_time": data.start_time,
            "end_time": data.end_time,
            "priority": data.priority
        }
    )

    booking_id = result.scalar_one()
    db.commit()

    return {
        "message": "Booking request submitted successfully",
        "booking_id": booking_id,
        "booking_status": "Pending"
    }


# --------------------------------------------------
# STUDENT / FACULTY: MY BOOKINGS
# --------------------------------------------------

@router.get("/my")
def get_my_bookings(
    booking_status: Optional[BookingStatus] = Query(None),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Student", "Faculty"))
):
    identity_column, identity_id = get_user_identity(current_user)

    query = booking_details_query() + f"""
        WHERE rb.{identity_column} = :identity_id
          AND (
              CAST(:booking_status AS VARCHAR) IS NULL
              OR rb.booking_status = :booking_status
          )
        ORDER BY rb.booking_date DESC, rb.start_time DESC
    """

    bookings = db.execute(
        text(query),
        {
            "identity_id": identity_id,
            "booking_status": booking_status
        }
    ).mappings().all()

    return {
        "total_bookings": len(bookings),
        "bookings": [dict(row) for row in bookings]
    }


# --------------------------------------------------
# STUDENT / FACULTY: CANCEL OWN BOOKING
# --------------------------------------------------

@router.patch("/{booking_id}/cancel")
def cancel_my_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Student", "Faculty"))
):
    identity_column, identity_id = get_user_identity(current_user)

    booking = db.execute(
        text(f"""
            SELECT booking_id, booking_status
            FROM resource_bookings
            WHERE booking_id = :booking_id
              AND {identity_column} = :identity_id
            FOR UPDATE
        """),
        {
            "booking_id": booking_id,
            "identity_id": identity_id
        }
    ).first()

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found or you do not have permission to cancel it"
        )

    if booking.booking_status not in ("Pending", "Approved"):
        raise HTTPException(
            status_code=400,
            detail="Only Pending or Approved bookings can be cancelled"
        )

    db.execute(
        text("""
            UPDATE resource_bookings
            SET booking_status = 'Cancelled'
            WHERE booking_id = :booking_id
        """),
        {"booking_id": booking_id}
    )

    db.commit()

    return {
        "message": "Booking cancelled successfully",
        "booking_id": booking_id,
        "booking_status": "Cancelled"
    }


# --------------------------------------------------
# ADMIN: VIEW ALL BOOKINGS
# --------------------------------------------------

@router.get("/admin")
def get_all_bookings(
    booking_status: Optional[BookingStatus] = Query(None),
    resource_id: Optional[int] = Query(None, gt=0),
    booking_date: Optional[date] = Query(None),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    query = booking_details_query() + """
        WHERE (
            CAST(:booking_status AS VARCHAR) IS NULL
            OR rb.booking_status = :booking_status
        )
        AND (
            CAST(:resource_id AS INTEGER) IS NULL
            OR rb.resource_id = :resource_id
        )
        AND (
            CAST(:booking_date AS DATE) IS NULL
            OR rb.booking_date = :booking_date
        )
        ORDER BY
            CASE rb.booking_status
                WHEN 'Pending' THEN 1
                WHEN 'Approved' THEN 2
                WHEN 'Rejected' THEN 3
                ELSE 4
            END,
            rb.booking_date DESC,
            rb.start_time
    """

    bookings = db.execute(
        text(query),
        {
            "booking_status": booking_status,
            "resource_id": resource_id,
            "booking_date": booking_date
        }
    ).mappings().all()

    return {
        "total_bookings": len(bookings),
        "bookings": [dict(row) for row in bookings]
    }


# --------------------------------------------------
# ADMIN: APPROVE / REJECT BOOKING
# --------------------------------------------------

@router.patch("/admin/{booking_id}/status")
def update_booking_status(
    booking_id: int,
    data: BookingStatusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    booking = db.execute(
        text("""
            SELECT
                booking_id,
                resource_id,
                booking_date,
                start_time,
                end_time,
                booking_status
            FROM resource_bookings
            WHERE booking_id = :booking_id
            FOR UPDATE
        """),
        {"booking_id": booking_id}
    ).first()

    if not booking:
        raise HTTPException(
            status_code=404,
            detail="Booking not found"
        )

    if booking.booking_status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="Only Pending bookings can be approved or rejected"
        )

    if data.booking_status == "Approved":
        # Lock the resource before checking conflicts.
        db.execute(
            text("""
                SELECT resource_id
                FROM resources
                WHERE resource_id = :resource_id
                FOR UPDATE
            """),
            {"resource_id": booking.resource_id}
        )

        resource = db.execute(
            text("""
                SELECT availability_status
                FROM resources
                WHERE resource_id = :resource_id
            """),
            {"resource_id": booking.resource_id}
        ).first()

        if not resource or resource.availability_status != "Available":
            raise HTTPException(
                status_code=400,
                detail="This resource is currently unavailable"
            )

        conflict = db.execute(
            text("""
                SELECT booking_id
                FROM resource_bookings
                WHERE resource_id = :resource_id
                  AND booking_date = :booking_date
                  AND booking_id <> :booking_id
                  AND booking_status = 'Approved'
                  AND start_time < :end_time
                  AND end_time > :start_time
                LIMIT 1
            """),
            {
                "resource_id": booking.resource_id,
                "booking_date": booking.booking_date,
                "booking_id": booking_id,
                "start_time": booking.start_time,
                "end_time": booking.end_time
            }
        ).first()

        if conflict:
            raise HTTPException(
                status_code=409,
                detail="Another booking has already been approved for this time slot"
            )

    db.execute(
        text("""
            UPDATE resource_bookings
            SET booking_status = :booking_status
            WHERE booking_id = :booking_id
        """),
        {
            "booking_id": booking_id,
            "booking_status": data.booking_status
        }
    )

    db.commit()

    return {
        "message": f"Booking {data.booking_status.lower()} successfully",
        "booking_id": booking_id,
        "booking_status": data.booking_status
    }
