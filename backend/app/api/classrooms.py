
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from typing import Literal

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/classrooms",
    tags=["Classroom Management"]
)


# =========================================================
# SCHEMAS
# =========================================================

RoomType = Literal[
    "Classroom",
    "Laboratory",
    "Seminar Hall"
]

RoomPurpose = Literal[
    "Regular",
    "Examination",
    "Both"
]


class ClassroomCreate(BaseModel):
    room_number: str = Field(min_length=1, max_length=30)
    building_id: int = Field(gt=0)
    room_type: RoomType
    capacity: int = Field(gt=0, le=1000)
    floor_number: int = Field(ge=0, le=100)
    room_purpose: RoomPurpose = "Regular"


class ClassroomUpdate(ClassroomCreate):
    pass


# =========================================================
# HELPERS
# =========================================================

def get_classroom(db: Session, classroom_id: int):
    classroom = db.execute(
        text("""
            SELECT
                cl.classroom_id,
                cl.room_number,
                cl.building_id,
                cl.room_type,
                cl.capacity,
                cl.floor_number,
                cl.room_purpose,
                b.building_name,
                b.building_code
            FROM classrooms cl
            JOIN buildings b
                ON b.building_id = cl.building_id
            WHERE cl.classroom_id = :classroom_id
        """),
        {"classroom_id": classroom_id}
    ).mappings().first()

    if not classroom:
        raise HTTPException(
            status_code=404,
            detail="Classroom not found"
        )

    return classroom


def verify_building(db: Session, building_id: int):
    building = db.execute(
        text("""
            SELECT
                building_id,
                building_name,
                building_code,
                number_of_floors
            FROM buildings
            WHERE building_id = :building_id
        """),
        {"building_id": building_id}
    ).mappings().first()

    if not building:
        raise HTTPException(
            status_code=404,
            detail="Building not found"
        )

    return building


def verify_room_number(
    db: Session,
    room_number: str,
    building_id: int,
    exclude_classroom_id: int | None = None
):
    existing = db.execute(
        text("""
            SELECT classroom_id
            FROM classrooms
            WHERE LOWER(TRIM(room_number)) = LOWER(TRIM(:room_number))
              AND building_id = :building_id
              AND (
                    CAST(:exclude_id AS INTEGER) IS NULL
                    OR classroom_id <> :exclude_id
              )
            LIMIT 1
        """),
        {
            "room_number": room_number,
            "building_id": building_id,
            "exclude_id": exclude_classroom_id
        }
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A classroom with this room number already exists in this building"
        )


def validate_floor(building, floor_number: int):
    if floor_number >= building["number_of_floors"]:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid floor number. This building has "
                f"{building['number_of_floors']} floors, numbered from "
                f"0 to {building['number_of_floors'] - 1}."
            )
        )


# =========================================================
# BUILDING OPTIONS
# =========================================================

@router.get("/options")
def get_classroom_options(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    buildings = db.execute(
        text("""
            SELECT
                building_id,
                building_name,
                building_code,
                location,
                number_of_floors
            FROM buildings
            ORDER BY building_name
        """)
    ).mappings().all()

    return {
        "buildings": [dict(row) for row in buildings],
        "room_types": [
            "Classroom",
            "Laboratory",
            "Seminar Hall"
        ],
        "room_purposes": [
            "Regular",
            "Examination",
            "Both"
        ]
    }


# =========================================================
# GET ALL CLASSROOMS
# =========================================================

@router.get("/")
def get_classrooms(
    building_id: int | None = Query(default=None, gt=0),
    room_type: RoomType | None = Query(default=None),
    floor_number: int | None = Query(default=None, ge=0),
    min_capacity: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    query = """
        SELECT
            cl.classroom_id,
            cl.room_number,
            cl.building_id,
            cl.room_type,
            cl.capacity,
            cl.floor_number,
            cl.room_purpose,
            b.building_name,
            b.building_code,
            b.location AS building_location,

            (
                SELECT COUNT(*)
                FROM timetables t
                WHERE t.classroom_id = cl.classroom_id
            ) AS timetable_assignments,

            (
                SELECT COUNT(*)
                FROM exam_schedules es
                WHERE es.classroom_id = cl.classroom_id
            ) AS examination_assignments

        FROM classrooms cl
        JOIN buildings b
            ON b.building_id = cl.building_id

        WHERE 1 = 1
    """

    params = {}

    if building_id:
        query += " AND cl.building_id = :building_id"
        params["building_id"] = building_id

    if room_type:
        query += " AND cl.room_type = :room_type"
        params["room_type"] = room_type

    if floor_number is not None:
        query += " AND cl.floor_number = :floor_number"
        params["floor_number"] = floor_number

    if min_capacity:
        query += " AND cl.capacity >= :min_capacity"
        params["min_capacity"] = min_capacity

    query += """
        ORDER BY b.building_name, cl.floor_number, cl.room_number
    """

    rows = db.execute(
        text(query),
        params
    ).mappings().all()

    return {
        "total_classrooms": len(rows),
        "classrooms": [dict(row) for row in rows]
    }


# =========================================================
# GET ONE CLASSROOM
# =========================================================

@router.get("/{classroom_id}")
def get_classroom_details(
    classroom_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    classroom = get_classroom(db, classroom_id)

    timetable_assignments = db.execute(
        text("""
            SELECT COUNT(*)
            FROM timetables
            WHERE classroom_id = :classroom_id
        """),
        {"classroom_id": classroom_id}
    ).scalar_one()

    examination_assignments = db.execute(
        text("""
            SELECT COUNT(*)
            FROM exam_schedules
            WHERE classroom_id = :classroom_id
        """),
        {"classroom_id": classroom_id}
    ).scalar_one()

    return {
        "classroom": dict(classroom),
        "assignments": {
            "timetable_assignments": timetable_assignments,
            "examination_assignments": examination_assignments,
            "total_assignments": (
                timetable_assignments + examination_assignments
            )
        }
    }


# =========================================================
# CREATE CLASSROOM
# =========================================================

@router.post("/")
def create_classroom(
    payload: ClassroomCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    building = verify_building(db, payload.building_id)

    verify_room_number(
        db,
        payload.room_number,
        payload.building_id
    )

    validate_floor(building, payload.floor_number)

    try:
        result = db.execute(
            text("""
                INSERT INTO classrooms (
                    room_number,
                    building_id,
                    room_type,
                    capacity,
                    floor_number,
                    room_purpose
                )
                VALUES (
                    :room_number,
                    :building_id,
                    :room_type,
                    :capacity,
                    :floor_number,
                    :room_purpose
                )
                RETURNING classroom_id
            """),
            payload.model_dump()
        )

        classroom_id = result.scalar_one()
        db.commit()

        return {
            "message": "Classroom created successfully",
            "classroom_id": classroom_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create classroom because of a database constraint"
        )


# =========================================================
# UPDATE CLASSROOM
# =========================================================

@router.put("/{classroom_id}")
def update_classroom(
    classroom_id: int,
    payload: ClassroomUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_classroom(db, classroom_id)

    building = verify_building(db, payload.building_id)

    verify_room_number(
        db,
        payload.room_number,
        payload.building_id,
        exclude_classroom_id=classroom_id
    )

    validate_floor(building, payload.floor_number)

    try:
        db.execute(
            text("""
                UPDATE classrooms
                SET
                    room_number = :room_number,
                    building_id = :building_id,
                    room_type = :room_type,
                    capacity = :capacity,
                    floor_number = :floor_number,
                    room_purpose = :room_purpose
                WHERE classroom_id = :classroom_id
            """),
            {
                **payload.model_dump(),
                "classroom_id": classroom_id
            }
        )

        db.commit()

        return {
            "message": "Classroom updated successfully",
            "classroom_id": classroom_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to update classroom because of a database constraint"
        )


# =========================================================
# DELETE CLASSROOM
# =========================================================

@router.delete("/{classroom_id}")
def delete_classroom(
    classroom_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_classroom(db, classroom_id)

    timetable_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM timetables
            WHERE classroom_id = :classroom_id
        """),
        {"classroom_id": classroom_id}
    ).scalar_one()

    examination_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM exam_schedules
            WHERE classroom_id = :classroom_id
        """),
        {"classroom_id": classroom_id}
    ).scalar_one()

    if timetable_count > 0 or examination_count > 0:
        raise HTTPException(
            status_code=409,
            detail=(
                "Cannot delete this classroom because it is assigned to "
                f"{timetable_count} timetable(s) and "
                f"{examination_count} examination schedule(s). "
                "Remove those assignments first."
            )
        )

    try:
        db.execute(
            text("""
                DELETE FROM classrooms
                WHERE classroom_id = :classroom_id
            """),
            {"classroom_id": classroom_id}
        )

        db.commit()

        return {
            "message": "Classroom deleted successfully"
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This classroom is referenced by another database record and cannot be deleted"
        )
