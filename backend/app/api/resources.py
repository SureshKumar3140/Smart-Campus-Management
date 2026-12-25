
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session
from typing import Literal

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/resources",
    tags=["Resource Management"]
)


ResourceStatus = Literal[
    "Available",
    "Unavailable",
    "Maintenance"
]


class ResourceCreate(BaseModel):
    resource_name: str = Field(min_length=2, max_length=100)
    resource_type: str = Field(min_length=2, max_length=50)
    description: str | None = None
    building_id: int | None = Field(default=None, gt=0)
    availability_status: ResourceStatus = "Available"


class ResourceUpdate(ResourceCreate):
    pass


def verify_building(building_id: int | None, db: Session):
    if building_id is None:
        return

    result = db.execute(
        text("""
            SELECT building_id
            FROM buildings
            WHERE building_id = :building_id
        """),
        {"building_id": building_id}
    ).first()

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Building not found."
        )


def get_resource(resource_id: int, db: Session):
    result = db.execute(
        text("""
            SELECT
                r.resource_id,
                r.resource_name,
                r.resource_type,
                r.description,
                r.building_id,
                r.availability_status,
                b.building_name,
                b.building_code
            FROM resources r
            LEFT JOIN buildings b
                ON r.building_id = b.building_id
            WHERE r.resource_id = :resource_id
        """),
        {"resource_id": resource_id}
    ).mappings().first()

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Resource not found."
        )

    return dict(result)


# --------------------------------------------------
# RESOURCE OPTIONS
# --------------------------------------------------

@router.get("/options")
def get_resource_options(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    buildings = db.execute(
        text("""
            SELECT
                building_id,
                building_name,
                building_code
            FROM buildings
            ORDER BY building_name
        """)
    ).mappings().all()

    return {
        "buildings": [dict(row) for row in buildings],
        "resource_types": [
            "Equipment",
            "Laboratory",
            "Library",
            "Sports",
            "Classroom",
            "Other"
        ],
        "availability_statuses": [
            "Available",
            "Unavailable",
            "Maintenance"
        ]
    }


# --------------------------------------------------
# LIST RESOURCES
# --------------------------------------------------

@router.get("/")
def get_resources(
    search: str | None = Query(default=None),
    building_id: int | None = Query(default=None, gt=0),
    resource_type: str | None = Query(default=None),
    availability_status: ResourceStatus | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    results = db.execute(
        text("""
            SELECT
                r.resource_id,
                r.resource_name,
                r.resource_type,
                r.description,
                r.building_id,
                r.availability_status,
                b.building_name,
                b.building_code,
                COUNT(rb.booking_id) AS total_bookings
            FROM resources r
            LEFT JOIN buildings b
                ON r.building_id = b.building_id
            LEFT JOIN resource_bookings rb
                ON r.resource_id = rb.resource_id
            WHERE
                (
                    CAST(:search AS VARCHAR) IS NULL
                    OR r.resource_name ILIKE
                       '%' || CAST(:search AS VARCHAR) || '%'
                    OR r.resource_type ILIKE
                       '%' || CAST(:search AS VARCHAR) || '%'
                )
                AND (
                    CAST(:building_id AS INTEGER) IS NULL
                    OR r.building_id = CAST(:building_id AS INTEGER)
                )
                AND (
                    CAST(:resource_type AS VARCHAR) IS NULL
                    OR r.resource_type = CAST(:resource_type AS VARCHAR)
                )
                AND (
                    CAST(:availability_status AS VARCHAR) IS NULL
                    OR r.availability_status =
                       CAST(:availability_status AS VARCHAR)
                )
            GROUP BY
                r.resource_id,
                b.building_name,
                b.building_code
            ORDER BY r.resource_id DESC
        """),
        {
            "search": search,
            "building_id": building_id,
            "resource_type": resource_type,
            "availability_status": availability_status
        }
    ).mappings().all()

    return {
        "total_resources": len(results),
        "resources": [dict(row) for row in results]
    }


# --------------------------------------------------
# RESOURCE DETAILS
# --------------------------------------------------

@router.get("/{resource_id}")
def get_resource_details(
    resource_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    resource = get_resource(resource_id, db)

    bookings = db.execute(
        text("""
            SELECT
                rb.booking_id,
                rb.booking_date,
                rb.start_time::TEXT AS start_time,
                rb.end_time::TEXT AS end_time,
                rb.priority,
                rb.booking_status,
                s.first_name AS student_first_name,
                s.last_name AS student_last_name,
                f.first_name AS faculty_first_name,
                f.last_name AS faculty_last_name
            FROM resource_bookings rb
            LEFT JOIN students s
                ON rb.student_id = s.student_id
            LEFT JOIN faculty f
                ON rb.faculty_id = f.faculty_id
            WHERE rb.resource_id = :resource_id
            ORDER BY rb.booking_date DESC, rb.start_time DESC
        """),
        {"resource_id": resource_id}
    ).mappings().all()

    return {
        "resource": resource,
        "bookings": [dict(row) for row in bookings]
    }


# --------------------------------------------------
# CREATE RESOURCE
# --------------------------------------------------

@router.post("/", status_code=201)
def create_resource(
    payload: ResourceCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    verify_building(payload.building_id, db)

    result = db.execute(
        text("""
            INSERT INTO resources (
                resource_name,
                resource_type,
                description,
                building_id,
                availability_status
            )
            VALUES (
                :resource_name,
                :resource_type,
                :description,
                :building_id,
                :availability_status
            )
            RETURNING resource_id
        """),
        payload.model_dump()
    ).scalar_one()

    db.commit()

    return {
        "message": "Resource created successfully.",
        "resource": get_resource(result, db)
    }


# --------------------------------------------------
# UPDATE RESOURCE
# --------------------------------------------------

@router.put("/{resource_id}")
def update_resource(
    resource_id: int,
    payload: ResourceUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_resource(resource_id, db)
    verify_building(payload.building_id, db)

    db.execute(
        text("""
            UPDATE resources
            SET
                resource_name = :resource_name,
                resource_type = :resource_type,
                description = :description,
                building_id = :building_id,
                availability_status = :availability_status
            WHERE resource_id = :resource_id
        """),
        {
            **payload.model_dump(),
            "resource_id": resource_id
        }
    )

    db.commit()

    return {
        "message": "Resource updated successfully.",
        "resource": get_resource(resource_id, db)
    }


# --------------------------------------------------
# DELETE RESOURCE
# --------------------------------------------------

@router.delete("/{resource_id}")
def delete_resource(
    resource_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_resource(resource_id, db)

    booking_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM resource_bookings
            WHERE resource_id = :resource_id
        """),
        {"resource_id": resource_id}
    ).scalar_one()

    if booking_count > 0:
        raise HTTPException(
            status_code=409,
            detail=(
                "This resource cannot be deleted because booking "
                "records are associated with it."
            )
        )

    db.execute(
        text("""
            DELETE FROM resources
            WHERE resource_id = :resource_id
        """),
        {"resource_id": resource_id}
    )

    db.commit()

    return {
        "message": "Resource deleted successfully."
    }
