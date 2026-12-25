
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/student-examinations",
    tags=["Student Examinations"]
)


# =========================================================
# GET MY EXAMINATION SCHEDULE
# =========================================================

@router.get("/me")
def get_my_examinations(
    academic_year: str | None = Query(
        default=None,
        min_length=4,
        max_length=20
    ),
    semester: int | None = Query(
        default=None,
        gt=0,
        le=12
    ),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Student"))
):
    # Derive student identity from the authenticated account.
    student_id = current_user.get("student_id")

    if not student_id:
        raise HTTPException(
            status_code=403,
            detail="No student profile is linked to this account."
        )

    # Verify student and obtain academic details.
    student = db.execute(
        text("""
            SELECT
                student_id,
                registration_number,
                first_name,
                last_name,
                program_id,
                current_semester
            FROM students
            WHERE student_id = :student_id
        """),
        {"student_id": student_id}
    ).mappings().first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student profile not found."
        )

    # Fetch examinations for courses in which the student
    # is currently enrolled.
    query = """
        SELECT DISTINCT
            e.examination_id,
            e.examination_name,
            e.examination_type,
            e.academic_year,
            e.semester,
            e.start_date AS examination_start_date,
            e.end_date AS examination_end_date,

            es.exam_schedule_id,
            es.exam_date,
            es.start_time::TEXT AS start_time,
            es.end_time::TEXT AS end_time,

            c.course_id,
            c.course_code,
            c.course_name,
            c.credits,

            cl.classroom_id,
            cl.room_number,
            cl.room_type,
            cl.floor_number,

            b.building_id,
            b.building_name,
            b.building_code,

            CASE
                WHEN es.exam_date < CURRENT_DATE
                    THEN 'Completed'
                WHEN es.exam_date = CURRENT_DATE
                    THEN 'Today'
                ELSE 'Upcoming'
            END AS schedule_status

        FROM course_enrollments ce

        JOIN courses c
            ON c.course_id = ce.course_id

        JOIN exam_schedules es
            ON es.course_id = c.course_id

        JOIN examinations e
            ON e.examination_id = es.examination_id

        JOIN classrooms cl
            ON cl.classroom_id = es.classroom_id

        LEFT JOIN buildings b
            ON b.building_id = cl.building_id

        WHERE ce.student_id = :student_id
          AND ce.status = 'Enrolled'
    """

    params = {
        "student_id": student_id
    }

    if academic_year is not None:
        query += """
            AND e.academic_year = :academic_year
        """
        params["academic_year"] = academic_year

    if semester is not None:
        query += """
            AND e.semester = :semester
        """
        params["semester"] = semester

    query += """
        ORDER BY
            es.exam_date ASC,
            start_time ASC,
            c.course_code ASC
    """

    rows = db.execute(
        text(query),
        params
    ).mappings().all()

    examinations = [dict(row) for row in rows]

    today = date.today()

    upcoming = [
        exam for exam in examinations
        if exam["exam_date"] >= today
    ]

    completed = [
        exam for exam in examinations
        if exam["exam_date"] < today
    ]

    return {
        "student": {
            "student_id": student["student_id"],
            "registration_number": student["registration_number"],
            "first_name": student["first_name"],
            "last_name": student["last_name"],
            "program_id": student["program_id"],
            "current_semester": student["current_semester"]
        },

        "filters": {
            "academic_year": academic_year,
            "semester": semester
        },

        "summary": {
            "total_examinations": len(examinations),
            "upcoming_examinations": len(upcoming),
            "completed_examinations": len(completed)
        },

        "examinations": examinations
    }
