
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text, bindparam
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/admin/timetable/bulk-management",
    tags=["Bulk Timetable Management"],
)


# ==========================================================
# REQUEST SCHEMA
# ==========================================================

class BulkTimetableDeleteRequest(BaseModel):
    academic_year: str = Field(
        min_length=4,
        max_length=20,
    )

    semester: int = Field(
        gt=0,
        le=20,
    )

    timetable_ids: list[int] = Field(
        min_length=1,
        max_length=500,
    )

    confirm: bool


# ==========================================================
# GET TIMETABLE ENTRIES WITH FILTERS
# ==========================================================

@router.get("/entries")
def get_timetable_entries(
    academic_year: str = Query(..., min_length=4, max_length=20),
    semester: Optional[int] = Query(None, gt=0, le=20),
    batch_id: Optional[int] = Query(None, gt=0),
    course_id: Optional[int] = Query(None, gt=0),

    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db),
):
    query = text("""
        SELECT
            t.timetable_id,
            t.academic_year,
            t.semester,

            t.batch_id,
            sb.batch_name,

            t.course_id,
            c.course_code,
            c.course_name,
            c.course_type,

            t.faculty_id,
            COALESCE(
                f.first_name || ' ' || f.last_name,
                f.first_name
            ) AS faculty_name,

            t.classroom_id,
            cl.room_number,
            cl.room_type,

            t.day_of_week,
            t.start_time,
            t.end_time

        FROM timetables t

        JOIN student_batches sb
            ON sb.batch_id = t.batch_id

        JOIN courses c
            ON c.course_id = t.course_id

        LEFT JOIN faculty f
            ON f.faculty_id = t.faculty_id

        JOIN classrooms cl
            ON cl.classroom_id = t.classroom_id

        WHERE t.academic_year = :academic_year

          AND (
              CAST(:semester AS INTEGER) IS NULL
              OR t.semester = :semester
          )

          AND (
              CAST(:batch_id AS INTEGER) IS NULL
              OR t.batch_id = :batch_id
          )

          AND (
              CAST(:course_id AS INTEGER) IS NULL
              OR t.course_id = :course_id
          )

        ORDER BY
            t.semester,
            sb.batch_name,
            t.day_of_week,
            t.start_time
    """)

    rows = db.execute(
        query,
        {
            "academic_year": academic_year,
            "semester": semester,
            "batch_id": batch_id,
            "course_id": course_id,
        },
    ).mappings().all()

    return {
        "academic_year": academic_year,
        "filters": {
            "semester": semester,
            "batch_id": batch_id,
            "course_id": course_id,
        },
        "total_entries": len(rows),
        "entries": [dict(row) for row in rows],
    }


# ==========================================================
# GET FILTER OPTIONS
# ==========================================================

@router.get("/filters")
def get_timetable_filter_options(
    academic_year: str = Query(..., min_length=4, max_length=20),

    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db),
):
    semesters = db.execute(
        text("""
            SELECT DISTINCT semester
            FROM timetables
            WHERE academic_year = :academic_year
            ORDER BY semester
        """),
        {
            "academic_year": academic_year,
        },
    ).scalars().all()

    batches = db.execute(
        text("""
            SELECT DISTINCT
                sb.batch_id,
                sb.batch_name,
                sb.semester
            FROM timetables t
            JOIN student_batches sb
                ON sb.batch_id = t.batch_id
            WHERE t.academic_year = :academic_year
            ORDER BY
                sb.semester,
                sb.batch_name
        """),
        {
            "academic_year": academic_year,
        },
    ).mappings().all()

    courses = db.execute(
        text("""
            SELECT DISTINCT
                c.course_id,
                c.course_code,
                c.course_name,
                t.semester
            FROM timetables t
            JOIN courses c
                ON c.course_id = t.course_id
            WHERE t.academic_year = :academic_year
            ORDER BY
                t.semester,
                c.course_code
        """),
        {
            "academic_year": academic_year,
        },
    ).mappings().all()

    return {
        "academic_year": academic_year,
        "semesters": list(semesters),
        "batches": [dict(row) for row in batches],
        "courses": [dict(row) for row in courses],
    }


# ==========================================================
# SELECTIVE BULK DELETE
# ==========================================================

@router.post("/delete-selected")
def delete_selected_timetable_entries(
    payload: BulkTimetableDeleteRequest,

    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db),
):
    if not payload.confirm:
        raise HTTPException(
            status_code=400,
            detail="Deletion was not confirmed.",
        )

    # Remove duplicate IDs while preserving the request order.
    timetable_ids = list(
        dict.fromkeys(payload.timetable_ids)
    )

    try:
        # Lock selected records to prevent concurrent changes
        # while validating and deleting them.
        select_query = text("""
            SELECT
                timetable_id,
                academic_year,
                semester
            FROM timetables
            WHERE timetable_id IN :timetable_ids
            FOR UPDATE
        """).bindparams(
            bindparam(
                "timetable_ids",
                expanding=True,
            )
        )

        selected_rows = db.execute(
            select_query,
            {
                "timetable_ids": timetable_ids,
            },
        ).mappings().all()

        selected_lookup = {
            row["timetable_id"]: row
            for row in selected_rows
        }

        # Every requested ID must exist.
        missing_ids = [
            timetable_id
            for timetable_id in timetable_ids
            if timetable_id not in selected_lookup
        ]

        if missing_ids:
            db.rollback()

            raise HTTPException(
                status_code=404,
                detail={
                    "message": (
                        "Some selected timetable entries "
                        "could not be found."
                    ),
                    "missing_timetable_ids": missing_ids,
                },
            )

        # Every selected row must belong to the chosen
        # academic year and semester.
        invalid_ids = []

        for timetable_id, row in selected_lookup.items():

            if (
                row["academic_year"] != payload.academic_year
                or row["semester"] != payload.semester
            ):
                invalid_ids.append(timetable_id)

        if invalid_ids:
            db.rollback()

            raise HTTPException(
                status_code=400,
                detail={
                    "message": (
                        "Some selected entries do not belong "
                        "to the specified academic year and semester."
                    ),
                    "invalid_timetable_ids": invalid_ids,
                },
            )

        # Delete only the validated selected timetable entries.
        delete_query = text("""
            DELETE FROM timetables
            WHERE timetable_id IN :timetable_ids
              AND academic_year = :academic_year
              AND semester = :semester
            RETURNING timetable_id
        """).bindparams(
            bindparam(
                "timetable_ids",
                expanding=True,
            )
        )

        deleted_ids = db.execute(
            delete_query,
            {
                "timetable_ids": timetable_ids,
                "academic_year": payload.academic_year,
                "semester": payload.semester,
            },
        ).scalars().all()

        if len(deleted_ids) != len(timetable_ids):
            db.rollback()

            raise HTTPException(
                status_code=409,
                detail=(
                    "The selected entries changed during deletion. "
                    "No changes were committed."
                ),
            )

        db.commit()

        return {
            "message": (
                "Selected timetable entries deleted successfully."
            ),
            "academic_year": payload.academic_year,
            "semester": payload.semester,
            "requested_count": len(timetable_ids),
            "deleted_count": len(deleted_ids),
            "deleted_timetable_ids": list(deleted_ids),
        }

    except HTTPException:
        raise

    except Exception:
        db.rollback()
        raise
