
from datetime import date
from typing import Optional, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/students",
    tags=["Students"]
)


# --------------------------------------------------
# REQUEST SCHEMAS
# --------------------------------------------------

class StudentCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    email: str = Field(min_length=1, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=15)
    gender: Optional[Literal["Male", "Female", "Other"]] = None
    admission_date: date
    current_semester: int = Field(gt=0)
    program_id: int = Field(gt=0)


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def verify_student_access(student_id: int, current_user: dict):
    if current_user["role"] == "Admin":
        return

    if (
        current_user["role"] == "Student"
        and current_user.get("student_id") == student_id
    ):
        return

    raise HTTPException(
        status_code=403,
        detail="You do not have permission to access this student's records."
    )


# --------------------------------------------------
# GET ALL STUDENTS
# --------------------------------------------------

@router.get("/")
def get_students(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    result = db.execute(
        text("""
            SELECT
                student_id,
                registration_number,
                first_name,
                last_name,
                email,
                phone,
                gender,
                admission_date,
                current_semester,
                program_id
            FROM students
            ORDER BY student_id
        """)
    ).mappings().all()

    return [dict(row) for row in result]


# --------------------------------------------------
# GET DEPARTMENTS
# --------------------------------------------------

@router.get("/departments")
def get_departments(
    db: Session = Depends(get_db)
):
    result = db.execute(
        text("""
            SELECT
                department_id,
                department_name,
                department_code
            FROM departments
            ORDER BY department_name
        """)
    ).mappings().all()

    return [dict(row) for row in result]


# --------------------------------------------------
# GET PROGRAMS
# --------------------------------------------------

@router.get("/programs")
def get_programs(
    department_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    query = """
        SELECT
            p.program_id,
            p.program_name,
            p.program_code,
            p.degree_level,
            p.duration_years,
            p.department_id,
            d.department_name
        FROM programs p
        JOIN departments d
            ON p.department_id = d.department_id
    """

    params = {}

    if department_id is not None:
        query += " WHERE p.department_id = :department_id"
        params["department_id"] = department_id

    query += " ORDER BY p.program_name"

    result = db.execute(
        text(query),
        params
    ).mappings().all()

    return [dict(row) for row in result]


# --------------------------------------------------
# GET STUDENT COURSES
# --------------------------------------------------

@router.get("/{student_id}/courses")
def get_student_courses(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("Admin", "Student")
    )
):
    verify_student_access(student_id, current_user)

    student = db.execute(
        text("""
            SELECT
                student_id,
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
            detail="Student not found"
        )

    result = db.execute(
        text("""
            SELECT
                ce.enrollment_id,
                ce.enrollment_date,
                ce.status AS enrollment_status,

                c.course_id,
                c.course_code,
                c.course_name,
                c.credits,
                c.semester,

                f.faculty_id,
                f.employee_id,
                f.first_name AS faculty_first_name,
                f.last_name AS faculty_last_name,
                f.email AS faculty_email,
                f.designation AS faculty_designation,

                p.program_id,
                p.program_name,
                p.program_code

            FROM course_enrollments ce

            JOIN courses c
                ON ce.course_id = c.course_id

            LEFT JOIN faculty f
                ON c.faculty_id = f.faculty_id

            LEFT JOIN programs p
                ON c.program_id = p.program_id

            WHERE ce.student_id = :student_id

            ORDER BY c.semester, c.course_code
        """),
        {"student_id": student_id}
    ).mappings().all()

    return {
        "student_id": student_id,
        "current_semester": student["current_semester"],
        "total_courses": len(result),
        "courses": [dict(row) for row in result]
    }


# --------------------------------------------------
# GET STUDENT TIMETABLE
# --------------------------------------------------


@router.get("/{student_id}/timetable")
def get_student_timetable(
    student_id: int,
    academic_year: str = Query(
        default="2026-27",
        min_length=4,
        max_length=20
    ),
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("Admin", "Student")
    )
):
    verify_student_access(student_id, current_user)

    student = db.execute(
        text("""
            SELECT
                student_id,
                current_semester,
                program_id
            FROM students
            WHERE student_id = :student_id
        """),
        {"student_id": student_id}
    ).mappings().first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    result = db.execute(
        text("""
            SELECT
                t.timetable_id,
                t.day_of_week,
                t.start_time::text AS start_time,
                t.end_time::text AS end_time,
                t.academic_year,
                t.semester,

                sb.batch_id,
                sb.batch_name,
                sb.section,

                c.course_id,
                c.course_code,
                c.course_name,
                c.credits,

                f.faculty_id,
                f.employee_id,
                f.first_name AS faculty_first_name,
                f.last_name AS faculty_last_name,
                f.designation AS faculty_designation,

                cl.classroom_id,
                cl.room_number,
                cl.room_type,
                cl.floor_number,

                b.building_id,
                b.building_name

            FROM batch_students bs

            JOIN student_batches sb
                ON sb.batch_id = bs.batch_id

            JOIN timetables t
                ON t.batch_id = sb.batch_id

            JOIN courses c
                ON c.course_id = t.course_id

            JOIN course_enrollments ce
                ON ce.student_id = bs.student_id
               AND ce.course_id = c.course_id
               AND ce.status = 'Enrolled'

            LEFT JOIN faculty f
                ON f.faculty_id = t.faculty_id

            LEFT JOIN classrooms cl
                ON cl.classroom_id = t.classroom_id

            LEFT JOIN buildings b
                ON b.building_id = cl.building_id

            WHERE bs.student_id = :student_id
              AND t.academic_year = :academic_year

            ORDER BY
                CASE t.day_of_week
                    WHEN 'Monday' THEN 1
                    WHEN 'Tuesday' THEN 2
                    WHEN 'Wednesday' THEN 3
                    WHEN 'Thursday' THEN 4
                    WHEN 'Friday' THEN 5
                    WHEN 'Saturday' THEN 6
                    WHEN 'Sunday' THEN 7
                    ELSE 8
                END,
                t.start_time
        """),
        {
            "student_id": student_id,
            "academic_year": academic_year
        }
    ).mappings().all()

    return {
        "student_id": student_id,
        "current_semester": student["current_semester"],
        "academic_year": academic_year,
        "total_classes": len(result),
        "timetable": [dict(row) for row in result]
    }



# --------------------------------------------------
# GET STUDENT ATTENDANCE
# --------------------------------------------------

@router.get("/{student_id}/attendance")
def get_student_attendance(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("Admin", "Student")
    )
):
    verify_student_access(student_id, current_user)

    student = db.execute(
        text("""
            SELECT
                student_id,
                current_semester
            FROM students
            WHERE student_id = :student_id
        """),
        {"student_id": student_id}
    ).mappings().first()

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    # Overall attendance summary.
    # Excused records are excluded from the denominator.
    summary = db.execute(
        text("""
            SELECT
                COUNT(*) FILTER (
                    WHERE status IN ('Present', 'Absent', 'Late')
                ) AS total_classes,

                COUNT(*) FILTER (
                    WHERE status = 'Present'
                ) AS present,

                COUNT(*) FILTER (
                    WHERE status = 'Absent'
                ) AS absent,

                COUNT(*) FILTER (
                    WHERE status = 'Late'
                ) AS late,

                COUNT(*) FILTER (
                    WHERE status = 'Excused'
                ) AS excused

            FROM attendance
            WHERE student_id = :student_id
        """),
        {"student_id": student_id}
    ).mappings().first()

    total = summary["total_classes"] or 0
    present = summary["present"] or 0
    absent = summary["absent"] or 0
    late = summary["late"] or 0
    excused = summary["excused"] or 0

    attended = present + late

    percentage = (
        round((attended / total) * 100, 2)
        if total > 0 else 0
    )

    # Subject-wise attendance
    subjects = db.execute(
        text("""
            SELECT
                c.course_id,
                c.course_code,
                c.course_name,
                c.credits,

                COUNT(a.attendance_id) FILTER (
                    WHERE a.status IN ('Present', 'Absent', 'Late')
                ) AS total_classes,

                COUNT(a.attendance_id) FILTER (
                    WHERE a.status = 'Present'
                ) AS present,

                COUNT(a.attendance_id) FILTER (
                    WHERE a.status = 'Absent'
                ) AS absent,

                COUNT(a.attendance_id) FILTER (
                    WHERE a.status = 'Late'
                ) AS late,

                COUNT(a.attendance_id) FILTER (
                    WHERE a.status = 'Excused'
                ) AS excused

            FROM attendance a

            JOIN courses c
                ON c.course_id = a.course_id

            WHERE a.student_id = :student_id

            GROUP BY
                c.course_id,
                c.course_code,
                c.course_name,
                c.credits

            ORDER BY c.course_code
        """),
        {"student_id": student_id}
    ).mappings().all()

    subject_data = []

    for subject in subjects:
        subject_total = subject["total_classes"] or 0
        subject_present = subject["present"] or 0
        subject_absent = subject["absent"] or 0
        subject_late = subject["late"] or 0
        subject_excused = subject["excused"] or 0

        subject_attended = subject_present + subject_late

        subject_percentage = (
            round(
                (subject_attended / subject_total) * 100,
                2
            )
            if subject_total > 0 else 0
        )

        subject_data.append({
            **dict(subject),
            "attended": subject_attended,
            "attendance_percentage": subject_percentage
        })

    # Detailed attendance history
    history = db.execute(
        text("""
            SELECT
                a.attendance_id,
                a.timetable_id,
                a.attendance_date,
                a.status,
                a.marked_at,

                c.course_id,
                c.course_code,
                c.course_name,

                f.faculty_id,
                f.first_name AS faculty_first_name,
                f.last_name AS faculty_last_name

            FROM attendance a

            JOIN courses c
                ON c.course_id = a.course_id

            LEFT JOIN faculty f
                ON f.faculty_id = a.faculty_id

            WHERE a.student_id = :student_id

            ORDER BY
                a.attendance_date DESC,
                a.marked_at DESC
        """),
        {"student_id": student_id}
    ).mappings().all()

    return {
        "student_id": student_id,
        "current_semester": student["current_semester"],

        "summary": {
            "total_classes": total,
            "present": present,
            "absent": absent,
            "late": late,
            "excused": excused,
            "attended": attended,
            "attendance_percentage": percentage,
            "attendance_requirement": 75,
            "is_below_requirement": (
                percentage < 75 if total > 0 else False
            )
        },

        "subjects": subject_data,

        "history": [dict(row) for row in history]
    }


# --------------------------------------------------
# GET STUDENT BY ID
# --------------------------------------------------

@router.get("/{student_id}")
def get_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(
        require_roles("Admin", "Student")
    )
):
    verify_student_access(student_id, current_user)

    result = db.execute(
        text("""
            SELECT *
            FROM students
            WHERE student_id = :student_id
        """),
        {"student_id": student_id}
    ).mappings().first()

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Student not found"
        )

    return dict(result)


# --------------------------------------------------
# CREATE STUDENT
# --------------------------------------------------

@router.post("/", status_code=201)
def create_student(
    student: StudentCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        roll_number = db.execute(
            text("""
                SELECT generate_student_roll_number(
                    :program_id,
                    :admission_date
                )
            """),
            {
                "program_id": student.program_id,
                "admission_date": student.admission_date
            }
        ).scalar_one()

        result = db.execute(
            text("""
                INSERT INTO students (
                    registration_number,
                    first_name,
                    last_name,
                    email,
                    phone,
                    gender,
                    admission_date,
                    current_semester,
                    program_id
                )
                VALUES (
                    :registration_number,
                    :first_name,
                    :last_name,
                    :email,
                    :phone,
                    :gender,
                    :admission_date,
                    :current_semester,
                    :program_id
                )
                RETURNING *
            """),
            {
                **student.model_dump(),
                "registration_number": roll_number
            }
        ).mappings().first()

        db.commit()

        return {
            "message": "Student registered successfully",
            "registration_number": roll_number,
            "student": dict(result)
        }

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email already exists or the selected program is invalid."
        )

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# UPDATE STUDENT
# --------------------------------------------------

@router.put("/{student_id}")
def update_student(
    student_id: int,
    student: StudentCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        result = db.execute(
            text("""
                UPDATE students
                SET
                    first_name = :first_name,
                    last_name = :last_name,
                    email = :email,
                    phone = :phone,
                    gender = :gender,
                    admission_date = :admission_date,
                    current_semester = :current_semester,
                    program_id = :program_id
                WHERE student_id = :student_id
                RETURNING *
            """),
            {
                **student.model_dump(),
                "student_id": student_id
            }
        ).mappings().first()

        if not result:
            db.rollback()

            raise HTTPException(
                status_code=404,
                detail="Student not found"
            )

        db.commit()

        return dict(result)

    except HTTPException:
        raise

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email already exists or the selected program is invalid."
        )


# --------------------------------------------------
# DELETE STUDENT
# --------------------------------------------------

@router.delete("/{student_id}")
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        result = db.execute(
            text("""
                DELETE FROM students
                WHERE student_id = :student_id
                RETURNING student_id
            """),
            {"student_id": student_id}
        ).first()

        if not result:
            raise HTTPException(
                status_code=404,
                detail="Student not found"
            )

        db.commit()

        return {
            "message": "Student deleted successfully",
            "student_id": student_id
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Cannot delete this student because related records exist."
        )
