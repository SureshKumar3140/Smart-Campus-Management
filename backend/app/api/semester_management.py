
from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/semesters",
    tags=["Semester Management"]
)


# =========================================================
# SCHEMAS
# =========================================================

class SemesterCreate(BaseModel):
    academic_year: str = Field(min_length=4, max_length=15)
    semester: int = Field(gt=0, le=20)
    start_date: date
    end_date: date
    status: Literal["Planned", "Active", "Completed"] = "Planned"


# =========================================================
# HELPERS
# =========================================================

def verify_semester(db: Session, semester_id: int):
    semester = db.execute(
        text("""
            SELECT *
            FROM academic_semesters
            WHERE semester_id = :semester_id
        """),
        {"semester_id": semester_id}
    ).mappings().first()

    if not semester:
        raise HTTPException(
            status_code=404,
            detail="Semester not found"
        )

    return semester


def validate_semester_dates(start_date: date, end_date: date):
    if end_date < start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be earlier than start date"
        )


# =========================================================
# SEMESTER MANAGEMENT
# =========================================================

@router.get("")
def get_semesters(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    rows = db.execute(
        text("""
            SELECT
                semester_id,
                academic_year,
                semester,
                start_date,
                end_date,
                status,
                created_at
            FROM academic_semesters
            ORDER BY academic_year DESC, semester
        """)
    ).mappings().all()

    return {
        "total_semesters": len(rows),
        "semesters": [dict(row) for row in rows]
    }


@router.get("/{semester_id}")
def get_semester(
    semester_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    semester = verify_semester(db, semester_id)

    return dict(semester)


@router.post("")
def create_semester(
    data: SemesterCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    validate_semester_dates(data.start_date, data.end_date)

    academic_year = data.academic_year.strip()

    existing = db.execute(
        text("""
            SELECT semester_id
            FROM academic_semesters
            WHERE academic_year = :academic_year
              AND semester = :semester
        """),
        {
            "academic_year": academic_year,
            "semester": data.semester
        }
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="This semester already exists for the academic year"
        )

    try:
        result = db.execute(
            text("""
                INSERT INTO academic_semesters (
                    academic_year,
                    semester,
                    start_date,
                    end_date,
                    status
                )
                VALUES (
                    :academic_year,
                    :semester,
                    :start_date,
                    :end_date,
                    :status
                )
                RETURNING semester_id
            """),
            {
                "academic_year": academic_year,
                "semester": data.semester,
                "start_date": data.start_date,
                "end_date": data.end_date,
                "status": data.status
            }
        )

        semester_id = result.scalar_one()
        db.commit()

        return {
            "message": "Semester created successfully",
            "semester_id": semester_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A semester with these details already exists"
        )

    except Exception:
        db.rollback()
        raise


@router.put("/{semester_id}")
def update_semester(
    semester_id: int,
    data: SemesterCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    verify_semester(db, semester_id)

    validate_semester_dates(data.start_date, data.end_date)

    academic_year = data.academic_year.strip()

    existing = db.execute(
        text("""
            SELECT semester_id
            FROM academic_semesters
            WHERE academic_year = :academic_year
              AND semester = :semester
              AND semester_id <> :semester_id
        """),
        {
            "academic_year": academic_year,
            "semester": data.semester,
            "semester_id": semester_id
        }
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Another semester already exists with this academic year and semester number"
        )

    try:
        db.execute(
            text("""
                UPDATE academic_semesters
                SET
                    academic_year = :academic_year,
                    semester = :semester,
                    start_date = :start_date,
                    end_date = :end_date,
                    status = :status
                WHERE semester_id = :semester_id
            """),
            {
                "academic_year": academic_year,
                "semester": data.semester,
                "start_date": data.start_date,
                "end_date": data.end_date,
                "status": data.status,
                "semester_id": semester_id
            }
        )

        db.commit()

        return {
            "message": "Semester updated successfully",
            "semester_id": semester_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A semester with these details already exists"
        )

    except Exception:
        db.rollback()
        raise


@router.delete("/{semester_id}")
def delete_semester(
    semester_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    semester = verify_semester(db, semester_id)

    linked_timetables = db.execute(
        text("""
            SELECT COUNT(*)
            FROM timetables
            WHERE academic_year = :academic_year
              AND semester = :semester
        """),
        {
            "academic_year": semester["academic_year"],
            "semester": semester["semester"]
        }
    ).scalar_one()

    if linked_timetables:
        raise HTTPException(
            status_code=409,
            detail=(
                "Cannot delete this semester because timetable "
                "entries are linked to it."
            )
        )

    try:
        db.execute(
            text("""
                DELETE FROM academic_semesters
                WHERE semester_id = :semester_id
            """),
            {"semester_id": semester_id}
        )

        db.commit()

        return {
            "message": "Semester deleted successfully"
        }

    except Exception:
        db.rollback()
        raise
