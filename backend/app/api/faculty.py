
from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text, bindparam
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles
import secrets
import string

from pydantic import EmailStr
from app.core.security import hash_password

class FacultyCreate(BaseModel):
    employee_id: str = Field(min_length=2, max_length=30)
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str | None = Field(default=None, max_length=50)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=15)
    designation: str = Field(min_length=2, max_length=50)
    department_id: int = Field(gt=0)


class FacultyUpdate(BaseModel):
    employee_id: str = Field(min_length=2, max_length=30)
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str | None = Field(default=None, max_length=50)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=15)
    designation: str = Field(min_length=2, max_length=50)
    department_id: int = Field(gt=0)

router = APIRouter(
    prefix="/faculty",
    tags=["Faculty Portal"]
)


AttendanceStatus = Literal["Present", "Absent", "Late", "Excused"]


class AttendanceRecord(BaseModel):
    student_id: int = Field(gt=0)
    status: AttendanceStatus


class AttendanceCreate(BaseModel):
    timetable_id: int = Field(gt=0)
    course_id: int = Field(gt=0)
    attendance_date: date
    records: list[AttendanceRecord] = Field(min_length=1)


class AttendanceUpdate(BaseModel):
    status: AttendanceStatus


# --------------------------------------------------
# HELPER FUNCTIONS
# --------------------------------------------------

def get_faculty_id(current_user):
    faculty_id = current_user.get("faculty_id")

    if not faculty_id:
        raise HTTPException(
            status_code=403,
            detail="No faculty profile is linked to this account"
        )

    return faculty_id


def verify_faculty(faculty_id, db):
    faculty = db.execute(
        text("""
            SELECT faculty_id
            FROM faculty
            WHERE faculty_id = :faculty_id
        """),
        {"faculty_id": faculty_id}
    ).first()

    if not faculty:
        raise HTTPException(
            status_code=404,
            detail="Faculty profile not found"
        )


def verify_assigned_course(faculty_id, course_id, db):
    course = db.execute(
        text("""
            SELECT course_id
            FROM courses
            WHERE course_id = :course_id
              AND faculty_id = :faculty_id
        """),
        {
            "course_id": course_id,
            "faculty_id": faculty_id
        }
    ).first()

    if not course:
        raise HTTPException(
            status_code=403,
            detail="This course is not assigned to you"
        )


# --------------------------------------------------
# FACULTY PROFILE
# --------------------------------------------------

@router.get("/me")
def get_my_profile(
    current_user=Depends(require_roles("Faculty")),
    db: Session = Depends(get_db)
):
    faculty_id = get_faculty_id(current_user)

    result = db.execute(
        text("""
            SELECT
                f.faculty_id,
                f.employee_id,
                f.first_name,
                f.last_name,
                f.email,
                f.phone,
                f.designation,
                f.department_id,
                d.department_name
            FROM faculty f
            LEFT JOIN departments d
                ON f.department_id = d.department_id
            WHERE f.faculty_id = :faculty_id
        """),
        {"faculty_id": faculty_id}
    ).mappings().first()

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Faculty profile not found"
        )

    return dict(result)


# --------------------------------------------------
# FACULTY DASHBOARD
# --------------------------------------------------

@router.get("/dashboard")
def faculty_dashboard(
    current_user=Depends(require_roles("Faculty")),
    db: Session = Depends(get_db)
):
    faculty_id = get_faculty_id(current_user)
    verify_faculty(faculty_id, db)

    result = db.execute(
        text("""
            SELECT
                (
                    SELECT COUNT(*)
                    FROM courses
                    WHERE faculty_id = :faculty_id
                ) AS total_courses,

                (
                    SELECT COUNT(DISTINCT ce.student_id)
                    FROM course_enrollments ce
                    JOIN courses c
                        ON ce.course_id = c.course_id
                    WHERE c.faculty_id = :faculty_id
                      AND ce.status = 'Enrolled'
                ) AS total_students,

                (
                    SELECT COUNT(*)
                    FROM timetables t
                    WHERE t.faculty_id = :faculty_id
                      AND LOWER(t.day_of_week) =
                          LOWER(TRIM(TO_CHAR(CURRENT_DATE, 'Day')))
                ) AS classes_today,

                (
                    SELECT COUNT(*)
                    FROM attendance
                    WHERE faculty_id = :faculty_id
                      AND attendance_date = CURRENT_DATE
                ) AS attendance_marked_today,

                (
                    SELECT COUNT(*)
                    FROM attendance
                    WHERE faculty_id = :faculty_id
                      AND status = 'Present'
                ) AS total_present,

                (
                    SELECT COUNT(*)
                    FROM attendance
                    WHERE faculty_id = :faculty_id
                      AND status IN ('Present', 'Absent', 'Late')
                ) AS total_attendance
        """),
        {"faculty_id": faculty_id}
    ).mappings().first()

    data = dict(result)

    total = data["total_attendance"]
    present = data["total_present"]

    data["attendance_percentage"] = (
        round((present / total) * 100, 2)
        if total else 0
    )

    return data


# --------------------------------------------------
# ASSIGNED COURSES
# --------------------------------------------------

@router.get("/courses")
def get_my_courses(
    current_user=Depends(require_roles("Faculty")),
    db: Session = Depends(get_db)
):
    faculty_id = get_faculty_id(current_user)

    results = db.execute(
        text("""
            SELECT
                c.course_id,
                c.course_code,
                c.course_name,
                c.credits,
                c.semester,
                c.program_id,
                p.program_name,
                p.program_code,
                COUNT(DISTINCT ce.student_id) FILTER (
                    WHERE ce.status = 'Enrolled'
                ) AS enrolled_students
            FROM courses c
            LEFT JOIN programs p
                ON c.program_id = p.program_id
            LEFT JOIN course_enrollments ce
                ON c.course_id = ce.course_id
            WHERE c.faculty_id = :faculty_id
            GROUP BY
                c.course_id,
                p.program_name,
                p.program_code
            ORDER BY c.semester, c.course_code
        """),
        {"faculty_id": faculty_id}
    ).mappings().all()

    return [dict(row) for row in results]


# --------------------------------------------------
# FACULTY TIMETABLE
# --------------------------------------------------


@router.get("/timetable")
def get_my_timetable(
    current_user=Depends(require_roles("Faculty")),
    db: Session = Depends(get_db)
):
    faculty_id = get_faculty_id(current_user)

    results = db.execute(
        text("""
            SELECT
                t.timetable_id,
                t.day_of_week AS day,
                t.start_time::text AS start_time,
                t.end_time::text AS end_time,
                t.academic_year,
                t.semester,
                t.classroom_id,
                t.batch_id,

                c.course_id,
                c.course_code,
                c.course_name,
                c.program_id,

                p.program_name,
                p.program_code,

                sb.batch_name,
                sb.section,

                cl.room_number,
                b.building_name

            FROM timetables t

            JOIN courses c
                ON t.course_id = c.course_id

            JOIN programs p
                ON c.program_id = p.program_id

            JOIN student_batches sb
                ON t.batch_id = sb.batch_id

            LEFT JOIN classrooms cl
                ON t.classroom_id = cl.classroom_id

            LEFT JOIN buildings b
                ON cl.building_id = b.building_id

            WHERE t.faculty_id = :faculty_id

            ORDER BY
                CASE LOWER(t.day_of_week)
                    WHEN 'monday' THEN 1
                    WHEN 'tuesday' THEN 2
                    WHEN 'wednesday' THEN 3
                    WHEN 'thursday' THEN 4
                    WHEN 'friday' THEN 5
                    WHEN 'saturday' THEN 6
                    ELSE 7
                END,
                t.start_time
        """),
        {"faculty_id": faculty_id}
    ).mappings().all()

    return [dict(row) for row in results]



# --------------------------------------------------
# ENROLLED STUDENTS
# --------------------------------------------------



@router.get("/students")
def get_my_students(
    timetable_id: int | None = Query(default=None, gt=0),
    current_user=Depends(require_roles("Faculty")),
    db: Session = Depends(get_db)
):
    faculty_id = get_faculty_id(current_user)

    # If a timetable ID is supplied, verify that it belongs to this faculty.
    if timetable_id is not None:
        scheduled_class = db.execute(
            text("""
                SELECT timetable_id
                FROM timetables
                WHERE timetable_id = :timetable_id
                  AND faculty_id = :faculty_id
            """),
            {
                "timetable_id": timetable_id,
                "faculty_id": faculty_id
            }
        ).first()

        if not scheduled_class:
            raise HTTPException(
                status_code=403,
                detail="You are not authorized to access this class."
            )

    # Without timetable_id, retrieve students from all assigned classes.
    # With timetable_id, retrieve students from that specific class.
    results = db.execute(
        text("""
            SELECT DISTINCT
                s.student_id,
                s.registration_number,
                s.first_name,
                s.last_name,
                s.email,
                s.phone,
                s.current_semester,
                s.program_id,

                c.course_id,
                c.course_code,
                c.course_name,

                sb.batch_id,
                sb.batch_name,
                sb.section

            FROM timetables t

            JOIN batch_students bs
                ON bs.batch_id = t.batch_id

            JOIN students s
                ON s.student_id = bs.student_id

            JOIN course_enrollments ce
                ON ce.student_id = s.student_id
               AND ce.course_id = t.course_id
               AND ce.status = 'Enrolled'

            JOIN courses c
                ON c.course_id = t.course_id

            JOIN student_batches sb
                ON sb.batch_id = t.batch_id

            WHERE t.faculty_id = :faculty_id
              AND (
                    CAST(:timetable_id AS INTEGER) IS NULL
                    OR t.timetable_id = :timetable_id
              )

            ORDER BY
                s.first_name,
                s.last_name,
                c.course_code
        """),
        {
            "faculty_id": faculty_id,
            "timetable_id": timetable_id
        }
    ).mappings().all()

    return [dict(row) for row in results]


# --------------------------------------------------
# VIEW ATTENDANCE
# --------------------------------------------------


@router.get("/attendance")
def get_my_attendance(
    timetable_id: int | None = Query(default=None, gt=0),
    attendance_date: date | None = None,
    current_user=Depends(require_roles("Faculty")),
    db: Session = Depends(get_db)
):
    faculty_id = get_faculty_id(current_user)

    results = db.execute(
        text("""
            SELECT
                a.attendance_id,
                a.timetable_id,
                a.attendance_date,
                a.status,
                a.marked_at,

                s.student_id,
                s.registration_number,
                s.first_name,
                s.last_name,

                c.course_id,
                c.course_code,
                c.course_name,

                sb.batch_name,
                sb.section

            FROM attendance a

            JOIN timetables t
                ON t.timetable_id = a.timetable_id

            JOIN students s
                ON s.student_id = a.student_id

            JOIN courses c
                ON c.course_id = a.course_id

            JOIN student_batches sb
                ON sb.batch_id = t.batch_id

            WHERE a.faculty_id = :faculty_id
              AND t.faculty_id = :faculty_id
              AND (
                    CAST(:timetable_id AS INTEGER) IS NULL
                    OR a.timetable_id = :timetable_id
              )
              AND (
                    CAST(:attendance_date AS DATE) IS NULL
                    OR a.attendance_date = :attendance_date
              )

            ORDER BY
                a.attendance_date DESC,
                c.course_code,
                s.first_name
        """),
        {
            "faculty_id": faculty_id,
            "timetable_id": timetable_id,
            "attendance_date": attendance_date
        }
    ).mappings().all()

    return [dict(row) for row in results]



# --------------------------------------------------
# MARK / SAVE ATTENDANCE
# --------------------------------------------------


@router.post("/attendance")
def mark_attendance(
    payload: AttendanceCreate,
    current_user=Depends(require_roles("Faculty")),
    db: Session = Depends(get_db)
):
    faculty_id = get_faculty_id(current_user)

    # Verify timetable assignment and retrieve its batch
    scheduled_class = db.execute(
        text("""
            SELECT
                timetable_id,
                course_id,
                faculty_id,
                batch_id,
                day_of_week
            FROM timetables
            WHERE timetable_id = :timetable_id
              AND course_id = :course_id
              AND faculty_id = :faculty_id
        """),
        {
            "timetable_id": payload.timetable_id,
            "course_id": payload.course_id,
            "faculty_id": faculty_id
        }
    ).mappings().first()

    if not scheduled_class:
        raise HTTPException(
            status_code=403,
            detail="Invalid timetable entry or you are not authorized to mark attendance."
        )

    # Verify attendance date matches scheduled weekday
    actual_day = payload.attendance_date.strftime("%A")

    if actual_day != scheduled_class["day_of_week"]:
        raise HTTPException(
            status_code=400,
            detail=(
                f"This class is scheduled on "
                f"{scheduled_class['day_of_week']}, not {actual_day}."
            )
        )

    student_ids = [record.student_id for record in payload.records]

    if len(student_ids) != len(set(student_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate student IDs in attendance request."
        )

    if not student_ids:
        raise HTTPException(
            status_code=400,
            detail="Attendance records cannot be empty."
        )

    # Validate that every student belongs to this batch
    batch_query = text("""
        SELECT student_id
        FROM batch_students
        WHERE batch_id = :batch_id
          AND student_id IN :student_ids
    """).bindparams(
        bindparam("student_ids", expanding=True)
    )

    batch_student_ids = set(
        db.execute(
            batch_query,
            {
                "batch_id": scheduled_class["batch_id"],
                "student_ids": student_ids
            }
        ).scalars().all()
    )

    # Validate active enrollment in the scheduled course
    enrollment_query = text("""
        SELECT student_id
        FROM course_enrollments
        WHERE course_id = :course_id
          AND status = 'Enrolled'
          AND student_id IN :student_ids
    """).bindparams(
        bindparam("student_ids", expanding=True)
    )

    enrolled_ids = set(
        db.execute(
            enrollment_query,
            {
                "course_id": payload.course_id,
                "student_ids": student_ids
            }
        ).scalars().all()
    )

    invalid_batch_ids = set(student_ids) - batch_student_ids
    invalid_enrollment_ids = set(student_ids) - enrolled_ids

    if invalid_batch_ids or invalid_enrollment_ids:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Some students do not belong to this batch or are not actively enrolled in this course.",
                "invalid_batch_student_ids": sorted(invalid_batch_ids),
                "invalid_enrollment_student_ids": sorted(invalid_enrollment_ids)
            }
        )

    try:
        saved = []

        for record in payload.records:
            attendance_id = db.execute(
                text("""
                    INSERT INTO attendance (
                        student_id,
                        course_id,
                        faculty_id,
                        timetable_id,
                        attendance_date,
                        status,
                        marked_at
                    )
                    VALUES (
                        :student_id,
                        :course_id,
                        :faculty_id,
                        :timetable_id,
                        :attendance_date,
                        :status,
                        CURRENT_TIMESTAMP
                    )
                    ON CONFLICT (
                        student_id,
                        timetable_id,
                        attendance_date
                    )
                    DO UPDATE SET
                        faculty_id = EXCLUDED.faculty_id,
                        course_id = EXCLUDED.course_id,
                        status = EXCLUDED.status,
                        marked_at = CURRENT_TIMESTAMP
                    RETURNING attendance_id
                """),
                {
                    "student_id": record.student_id,
                    "course_id": payload.course_id,
                    "faculty_id": faculty_id,
                    "timetable_id": payload.timetable_id,
                    "attendance_date": payload.attendance_date,
                    "status": record.status
                }
            ).scalar_one()

            saved.append({
                "student_id": record.student_id,
                "attendance_id": attendance_id,
                "status": record.status
            })

        db.commit()

        return {
            "message": "Attendance saved successfully",
            "timetable_id": payload.timetable_id,
            "course_id": payload.course_id,
            "attendance_date": payload.attendance_date,
            "records_saved": len(saved),
            "records": saved
        }

    except Exception:
        db.rollback()
        raise



# --------------------------------------------------
# UPDATE ATTENDANCE
# --------------------------------------------------

@router.put("/attendance/{attendance_id}")
def update_attendance(
    attendance_id: int,
    payload: AttendanceUpdate,
    current_user=Depends(require_roles("Faculty")),
    db: Session = Depends(get_db)
):
    faculty_id = get_faculty_id(current_user)

    result = db.execute(
        text("""
            UPDATE attendance
            SET
                status = :status,
                marked_at = CURRENT_TIMESTAMP

            WHERE attendance_id = :attendance_id
              AND faculty_id = :faculty_id

            RETURNING
                attendance_id,
                timetable_id,
                student_id,
                course_id,
                attendance_date,
                status
        """),
        {
            "attendance_id": attendance_id,
            "faculty_id": faculty_id,
            "status": payload.status
        }
    ).mappings().first()

    if not result:
        raise HTTPException(
            status_code=404,
            detail="Attendance record not found or access denied"
        )

    db.commit()

    return {
        "message": "Attendance updated successfully",
        "attendance": dict(result)
    }

# ==================================================
# ADMIN - FACULTY MANAGEMENT
# ==================================================

def generate_temporary_password():
    characters = string.ascii_letters + string.digits + "!@#$%"
    password = [
        secrets.choice(string.ascii_uppercase),
        secrets.choice(string.ascii_lowercase),
        secrets.choice(string.digits),
        secrets.choice("!@#$%")
    ]

    password.extend(
        secrets.choice(characters) for _ in range(12)
    )

    secrets.SystemRandom().shuffle(password)
    return "".join(password)


def verify_department(db: Session, department_id: int):
    department = db.execute(
        text("""
            SELECT department_id
            FROM departments
            WHERE department_id = :department_id
        """),
        {"department_id": department_id}
    ).first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found."
        )


# --------------------------------------------------
# GET DEPARTMENTS FOR FACULTY FORM
# --------------------------------------------------

@router.get("/admin/departments")
def get_faculty_departments(
    current_user: dict = Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    rows = db.execute(
        text("""
            SELECT department_id, department_name
            FROM departments
            ORDER BY department_name
        """)
    ).mappings().all()

    return [dict(row) for row in rows]


# --------------------------------------------------
# GET ALL FACULTY
# --------------------------------------------------

@router.get("/admin")
def get_all_faculty(
    current_user: dict = Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    rows = db.execute(
        text("""
            SELECT
                f.faculty_id,
                f.employee_id,
                f.first_name,
                f.last_name,
                f.email,
                f.phone,
                f.designation,
                f.department_id,
                d.department_name,
                u.user_id,
                u.is_active,
                u.must_change_password,
                COUNT(DISTINCT c.course_id) AS total_courses
            FROM faculty f
            JOIN departments d
                ON d.department_id = f.department_id
            LEFT JOIN users u
                ON u.faculty_id = f.faculty_id
            LEFT JOIN courses c
                ON c.faculty_id = f.faculty_id
            GROUP BY
                f.faculty_id,
                f.employee_id,
                f.first_name,
                f.last_name,
                f.email,
                f.phone,
                f.designation,
                f.department_id,
                d.department_name,
                u.user_id,
                u.is_active,
                u.must_change_password
            ORDER BY f.faculty_id
        """)
    ).mappings().all()

    return {
        "total_faculty": len(rows),
        "faculty": [dict(row) for row in rows]
    }


# --------------------------------------------------
# GET SINGLE FACULTY
# --------------------------------------------------

@router.get("/admin/{faculty_id}")
def get_faculty_details(
    faculty_id: int,
    current_user: dict = Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    faculty = db.execute(
        text("""
            SELECT
                f.*,
                d.department_name,
                u.user_id,
                u.is_active,
                u.must_change_password
            FROM faculty f
            JOIN departments d
                ON d.department_id = f.department_id
            LEFT JOIN users u
                ON u.faculty_id = f.faculty_id
            WHERE f.faculty_id = :faculty_id
        """),
        {"faculty_id": faculty_id}
    ).mappings().first()

    if not faculty:
        raise HTTPException(
            status_code=404,
            detail="Faculty member not found."
        )

    return dict(faculty)


# --------------------------------------------------
# CREATE FACULTY + LOGIN ACCOUNT
# --------------------------------------------------

@router.post("/admin", status_code=201)
def create_faculty(
    data: FacultyCreate,
    current_user: dict = Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    try:
        verify_department(db, data.department_id)

        email = str(data.email).lower()

        existing = db.execute(
            text("""
                SELECT faculty_id
                FROM faculty
                WHERE LOWER(email) = :email
                   OR employee_id = :employee_id

                UNION

                SELECT faculty_id
                FROM users
                WHERE LOWER(email) = :email
            """),
            {
                "email": email,
                "employee_id": data.employee_id
            }
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="Email or employee ID already exists."
            )

        temporary_password = generate_temporary_password()

        faculty = db.execute(
            text("""
                INSERT INTO faculty (
                    employee_id,
                    first_name,
                    last_name,
                    email,
                    phone,
                    designation,
                    department_id
                )
                VALUES (
                    :employee_id,
                    :first_name,
                    :last_name,
                    :email,
                    :phone,
                    :designation,
                    :department_id
                )
                RETURNING faculty_id
            """),
            {
                "employee_id": data.employee_id,
                "first_name": data.first_name,
                "last_name": data.last_name,
                "email": email,
                "phone": data.phone,
                "designation": data.designation,
                "department_id": data.department_id
            }
        ).mappings().first()

        faculty_id = faculty["faculty_id"]

        db.execute(
            text("""
                INSERT INTO users (
                    email,
                    password_hash,
                    role,
                    faculty_id,
                    is_active,
                    must_change_password
                )
                VALUES (
                    :email,
                    :password_hash,
                    'Faculty',
                    :faculty_id,
                    TRUE,
                    TRUE
                )
            """),
            {
                "email": email,
                "password_hash": hash_password(temporary_password),
                "faculty_id": faculty_id
            }
        )

        db.commit()

        return {
            "message": "Faculty member and login account created successfully.",
            "faculty_id": faculty_id,
            "employee_id": data.employee_id,
            "email": email,
            "temporary_password": temporary_password,
            "must_change_password": True
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create faculty member."
        )


# --------------------------------------------------
# UPDATE FACULTY
# --------------------------------------------------

@router.put("/admin/{faculty_id}")
def update_faculty(
    faculty_id: int,
    data: FacultyUpdate,
    current_user: dict = Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    try:
        faculty = db.execute(
            text("""
                SELECT faculty_id
                FROM faculty
                WHERE faculty_id = :faculty_id
                FOR UPDATE
            """),
            {"faculty_id": faculty_id}
        ).first()

        if not faculty:
            raise HTTPException(
                status_code=404,
                detail="Faculty member not found."
            )

        verify_department(db, data.department_id)

        email = str(data.email).lower()

        duplicate = db.execute(
            text("""
                SELECT faculty_id
                FROM faculty
                WHERE (
                    LOWER(email) = :email
                    OR employee_id = :employee_id
                )
                AND faculty_id <> :faculty_id

                UNION

                SELECT faculty_id
                FROM users
                WHERE LOWER(email) = :email
                  AND faculty_id <> :faculty_id
            """),
            {
                "email": email,
                "employee_id": data.employee_id,
                "faculty_id": faculty_id
            }
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Email or employee ID is already used by another account."
            )

        db.execute(
            text("""
                UPDATE faculty
                SET
                    employee_id = :employee_id,
                    first_name = :first_name,
                    last_name = :last_name,
                    email = :email,
                    phone = :phone,
                    designation = :designation,
                    department_id = :department_id
                WHERE faculty_id = :faculty_id
            """),
            {
                "employee_id": data.employee_id,
                "first_name": data.first_name,
                "last_name": data.last_name,
                "email": email,
                "phone": data.phone,
                "designation": data.designation,
                "department_id": data.department_id,
                "faculty_id": faculty_id
            }
        )

        db.execute(
            text("""
                UPDATE users
                SET email = :email
                WHERE faculty_id = :faculty_id
            """),
            {
                "email": email,
                "faculty_id": faculty_id
            }
        )

        db.commit()

        return {
            "message": "Faculty details updated successfully.",
            "faculty_id": faculty_id
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update faculty details."
        )


# --------------------------------------------------
# DELETE FACULTY
# --------------------------------------------------

@router.delete("/admin/{faculty_id}")
def delete_faculty(
    faculty_id: int,
    current_user: dict = Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    try:
        faculty = db.execute(
            text("""
                SELECT faculty_id
                FROM faculty
                WHERE faculty_id = :faculty_id
                FOR UPDATE
            """),
            {"faculty_id": faculty_id}
        ).first()

        if not faculty:
            raise HTTPException(
                status_code=404,
                detail="Faculty member not found."
            )

        linked_records = {}

        for table in (
            "courses",
            "timetables",
            "attendance",
            "resource_bookings"
        ):
            count = db.execute(
                text(f"""
                    SELECT COUNT(*)
                    FROM {table}
                    WHERE faculty_id = :faculty_id
                """),
                {"faculty_id": faculty_id}
            ).scalar()

            if count:
                linked_records[table] = count

        if linked_records:
            raise HTTPException(
                status_code=409,
                detail={
                    "message": "Cannot delete faculty member because academic records are linked to this account.",
                    "linked_records": linked_records
                }
            )

        db.execute(
            text("""
                DELETE FROM users
                WHERE faculty_id = :faculty_id
            """),
            {"faculty_id": faculty_id}
        )

        db.execute(
            text("""
                DELETE FROM faculty
                WHERE faculty_id = :faculty_id
            """),
            {"faculty_id": faculty_id}
        )

        db.commit()

        return {
            "message": "Faculty member and associated login account deleted successfully."
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to delete faculty member."
        )
