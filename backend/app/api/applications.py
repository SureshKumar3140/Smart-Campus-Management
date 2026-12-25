
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles
from app.core.security import (
    generate_temporary_password,
    hash_password
)

router = APIRouter(
    prefix="/applications",
    tags=["Student Applications"]
)


# --------------------------------------------------
# SCHEMAS
# --------------------------------------------------

class ApplicationCreate(BaseModel):
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str | None = Field(default=None, max_length=50)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=15)
    gender: Literal["Male", "Female", "Other"] | None = None
    department_id: int = Field(gt=0)
    program_id: int = Field(gt=0)


class ApplicationDecision(BaseModel):
    rejection_reason: str | None = None


# --------------------------------------------------
# SUBMIT APPLICATION (PUBLIC)
# --------------------------------------------------

@router.post("/")
def submit_application(
    data: ApplicationCreate,
    db: Session = Depends(get_db)
):
    try:
        # Verify selected program belongs to department
        program = db.execute(
            text("""
                SELECT program_id
                FROM programs
                WHERE program_id = :program_id
                  AND department_id = :department_id
            """),
            {
                "program_id": data.program_id,
                "department_id": data.department_id
            }
        ).first()

        if not program:
            raise HTTPException(
                status_code=400,
                detail="Invalid program for selected department."
            )

        # Check existing student
        existing_student = db.execute(
            text("""
                SELECT student_id
                FROM students
                WHERE LOWER(email) = LOWER(:email)
            """),
            {"email": str(data.email)}
        ).first()

        # Check existing pending application
        existing_application = db.execute(
            text("""
                SELECT application_id
                FROM student_applications
                WHERE LOWER(email) = LOWER(:email)
                  AND status = 'Pending'
            """),
            {"email": str(data.email)}
        ).first()

        if existing_student or existing_application:
            raise HTTPException(
                status_code=409,
                detail=(
                    "Student or pending application already exists "
                    "with this email."
                )
            )

        # Create application
        result = db.execute(
            text("""
                INSERT INTO student_applications (
                    first_name,
                    last_name,
                    email,
                    phone,
                    gender,
                    department_id,
                    program_id,
                    current_semester
                )
                VALUES (
                    :first_name,
                    :last_name,
                    :email,
                    :phone,
                    :gender,
                    :department_id,
                    :program_id,
                    1
                )
                RETURNING
                    application_id,
                    status,
                    application_date
            """),
            {
                "first_name": data.first_name,
                "last_name": data.last_name,
                "email": str(data.email),
                "phone": data.phone,
                "gender": data.gender,
                "department_id": data.department_id,
                "program_id": data.program_id
            }
        ).mappings().first()

        db.commit()

        return {
            "message": "Application submitted successfully.",
            "application_id": result["application_id"],
            "status": result["status"],
            "application_date": result["application_date"]
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# GET APPLICATIONS (ADMIN ONLY)
# --------------------------------------------------

@router.get("/")
def get_applications(
    status: str | None = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    if status and status not in ["Pending", "Approved", "Declined"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid application status."
        )

    query = """
        SELECT
            a.application_id,
            a.first_name,
            a.last_name,
            a.email,
            a.phone,
            a.gender,
            a.department_id,
            d.department_name,
            a.program_id,
            p.program_name,
            a.admission_date,
            a.current_semester,
            a.status,
            a.application_date,
            a.rejection_reason
        FROM student_applications a
        JOIN departments d
            ON d.department_id = a.department_id
        JOIN programs p
            ON p.program_id = a.program_id
    """

    params = {}

    if status:
        query += " WHERE a.status = :status"
        params["status"] = status

    query += " ORDER BY a.application_date ASC, a.application_id ASC"

    rows = db.execute(
        text(query),
        params
    ).mappings().all()

    return [dict(row) for row in rows]


# --------------------------------------------------
# APPROVE APPLICATION (ADMIN ONLY)
# --------------------------------------------------

@router.post("/{application_id}/approve")
def approve_application(
    application_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        # --------------------------------------------------
        # 1. LOCK AND VALIDATE APPLICATION
        # --------------------------------------------------

        application = db.execute(
            text("""
                SELECT *
                FROM student_applications
                WHERE application_id = :id
                FOR UPDATE
            """),
            {"id": application_id}
        ).mappings().first()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found."
            )

        if application["status"] != "Pending":
            raise HTTPException(
                status_code=409,
                detail="Only pending applications can be approved."
            )

        # --------------------------------------------------
        # 2. CHECK DUPLICATE EMAIL
        # --------------------------------------------------

        duplicate = db.execute(
            text("""
                SELECT student_id
                FROM students
                WHERE LOWER(email) = LOWER(:email)
            """),
            {"email": application["email"]}
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="A student with this email already exists."
            )

        existing_user = db.execute(
            text("""
                SELECT user_id
                FROM users
                WHERE LOWER(email) = LOWER(:email)
            """),
            {"email": application["email"]}
        ).first()

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="A user account with this email already exists."
            )

        current_semester = application["current_semester"]

        # Academic year and section for the current batch setup
        academic_year = "2026-27"
        section = "A"

        # --------------------------------------------------
        # 3. GENERATE REGISTRATION NUMBER
        # --------------------------------------------------

        roll_number = db.execute(
            text("""
                SELECT generate_student_roll_number(
                    :program_id,
                    CURRENT_DATE
                )
            """),
            {
                "program_id": application["program_id"]
            }
        ).scalar_one()

        # --------------------------------------------------
        # 4. CREATE STUDENT
        # --------------------------------------------------

        student = db.execute(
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
                    CURRENT_DATE,
                    :current_semester,
                    :program_id
                )
                RETURNING student_id, admission_date
            """),
            {
                "registration_number": roll_number,
                "first_name": application["first_name"],
                "last_name": application["last_name"],
                "email": application["email"],
                "phone": application["phone"],
                "gender": application["gender"],
                "current_semester": current_semester,
                "program_id": application["program_id"]
            }
        ).mappings().first()

        student_id = student["student_id"]

        # --------------------------------------------------
        # 5. FIND AND LOCK MATCHING BATCH
        # --------------------------------------------------

        batch = db.execute(
            text("""
                SELECT
                    sb.batch_id,
                    sb.batch_name,
                    sb.capacity,
                    sb.home_classroom_id,
                    c.room_number
                FROM student_batches sb
                LEFT JOIN classrooms c
                    ON c.classroom_id = sb.home_classroom_id
                WHERE sb.program_id = :program_id
                  AND sb.semester = :semester
                  AND sb.academic_year = :academic_year
                  AND sb.section = :section
                  AND sb.status = 'Active'
                FOR UPDATE OF sb
            """),
            {
                "program_id": application["program_id"],
                "semester": current_semester,
                "academic_year": academic_year,
                "section": section
            }
        ).mappings().first()

        if not batch:
            raise HTTPException(
                status_code=409,
                detail=(
                    "No active batch is configured for this "
                    "program and semester. Please create or "
                    "activate the batch before approving."
                )
            )

        # --------------------------------------------------
        # 6. CHECK BATCH CAPACITY
        # --------------------------------------------------

        assigned_students = db.execute(
            text("""
                SELECT COUNT(*)
                FROM batch_students
                WHERE batch_id = :batch_id
            """),
            {
                "batch_id": batch["batch_id"]
            }
        ).scalar_one()

        if assigned_students >= batch["capacity"]:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Batch {batch['batch_name']} is full. "
                    "Please increase its capacity or create "
                    "another section."
                )
            )

        # --------------------------------------------------
        # 7. ASSIGN STUDENT TO BATCH
        # --------------------------------------------------

        db.execute(
            text("""
                INSERT INTO batch_students (
                    batch_id,
                    student_id
                )
                VALUES (
                    :batch_id,
                    :student_id
                )
            """),
            {
                "batch_id": batch["batch_id"],
                "student_id": student_id
            }
        )

        # --------------------------------------------------
        # 8. AUTOMATIC COURSE ENROLLMENT
        # --------------------------------------------------

        enrollment_rows = db.execute(
            text("""
                INSERT INTO course_enrollments (
                    student_id,
                    course_id,
                    enrollment_date,
                    status
                )
                SELECT
                    :student_id,
                    c.course_id,
                    CURRENT_DATE,
                    'Enrolled'
                FROM courses c
                WHERE c.program_id = :program_id
                  AND c.semester = :current_semester

                ON CONFLICT (student_id, course_id)
                DO NOTHING

                RETURNING course_id
            """),
            {
                "student_id": student_id,
                "program_id": application["program_id"],
                "current_semester": current_semester
            }
        ).mappings().all()

        if not enrollment_rows:
            raise HTTPException(
                status_code=409,
                detail=(
                    "No courses are configured for this program "
                    "and semester. Please configure the curriculum "
                    "before approving this application."
                )
            )

        # --------------------------------------------------
        # 9. CREATE STUDENT LOGIN ACCOUNT
        # --------------------------------------------------

        temporary_password = generate_temporary_password()
        hashed_password = hash_password(temporary_password)

        new_user = db.execute(
            text("""
                INSERT INTO users (
                    email,
                    password_hash,
                    role,
                    student_id,
                    is_active,
                    must_change_password
                )
                VALUES (
                    :email,
                    :password_hash,
                    'Student',
                    :student_id,
                    TRUE,
                    TRUE
                )
                RETURNING user_id
            """),
            {
                "email": application["email"],
                "password_hash": hashed_password,
                "student_id": student_id
            }
        ).mappings().first()

        user_id = new_user["user_id"]

        # --------------------------------------------------
        # 10. CREATE WELCOME NOTIFICATION
        # --------------------------------------------------

        classroom_message = (
            f"Home classroom: {batch['room_number']}"
            if batch["room_number"]
            else "Home classroom: Not assigned yet"
        )

        welcome_message = (
            f"Welcome to Aurelia University, "
            f"{application['first_name']}!\n\n"
            f"Your admission has been approved successfully.\n\n"
            f"Registration Number: {roll_number}\n"
            f"Semester: {current_semester}\n"
            f"Academic Year: {academic_year}\n"
            f"Batch: {batch['batch_name']}\n"
            f"{classroom_message}\n\n"
            f"You have been enrolled in "
            f"{len(enrollment_rows)} courses.\n\n"
            f"Please log in to your student dashboard "
            f"to access your academic information. "
            f"Your timetable and other classroom details "
            f"will be shared when available."
        )

        db.execute(
            text("""
                INSERT INTO notifications (
                    user_id,
                    title,
                    message,
                    notification_type,
                    is_read
                )
                VALUES (
                    :user_id,
                    :title,
                    :message,
                    'General',
                    FALSE
                )
            """),
            {
                "user_id": user_id,
                "title": "Welcome to Aurelia University!",
                "message": welcome_message
            }
        )

        # --------------------------------------------------
        # 11. UPDATE APPLICATION STATUS
        # --------------------------------------------------

        db.execute(
            text("""
                UPDATE student_applications
                SET
                    status = 'Approved',
                    admission_date = CURRENT_DATE,
                    current_semester = :current_semester,
                    reviewed_at = CURRENT_TIMESTAMP,
                    reviewed_by = :reviewed_by
                WHERE application_id = :id
            """),
            {
                "id": application_id,
                "current_semester": current_semester,
                "reviewed_by": current_user["user_id"]
            }
        )

        # --------------------------------------------------
        # 12. COMMIT ALL OPERATIONS
        # --------------------------------------------------

        db.commit()

        return {
            "message": "Application approved successfully.",
            "student_id": student_id,
            "user_id": user_id,
            "email": application["email"],
            "registration_number": roll_number,
            "admission_date": student["admission_date"],
            "current_semester": current_semester,
            "batch_id": batch["batch_id"],
            "batch_name": batch["batch_name"],
            "enrolled_courses": len(enrollment_rows),
            "temporary_password": temporary_password,
            "must_change_password": True,
            "notification_created": True
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise


# --------------------------------------------------
# REJECT APPLICATION (ADMIN ONLY)
# --------------------------------------------------

@router.post("/{application_id}/reject")
def reject_application(
    application_id: int,
    data: ApplicationDecision,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        application = db.execute(
            text("""
                SELECT status
                FROM student_applications
                WHERE application_id = :id
                FOR UPDATE
            """),
            {"id": application_id}
        ).mappings().first()

        if not application:
            raise HTTPException(
                status_code=404,
                detail="Application not found."
            )

        if application["status"] != "Pending":
            raise HTTPException(
                status_code=409,
                detail="Only pending applications can be rejected."
            )

        db.execute(
            text("""
                UPDATE student_applications
                SET
                    status = 'Declined',
                    rejection_reason = :reason,
                    reviewed_at = CURRENT_TIMESTAMP,
                    reviewed_by = :reviewed_by
                WHERE application_id = :id
            """),
            {
                "id": application_id,
                "reason": data.rejection_reason,
                "reviewed_by": current_user["user_id"]
            }
        )

        db.commit()

        return {
            "message": "Application declined successfully."
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise
