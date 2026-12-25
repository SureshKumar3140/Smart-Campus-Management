
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/academic",
    tags=["Department and Program Management"]
)


# =========================================================
# SCHEMAS
# =========================================================

class DepartmentCreate(BaseModel):
    department_name: str = Field(min_length=2, max_length=100)
    department_code: str = Field(min_length=2, max_length=20)


class ProgramCreate(BaseModel):
    program_name: str = Field(min_length=2, max_length=100)
    program_code: str = Field(min_length=2, max_length=20)
    program_level: str = Field(min_length=2, max_length=30)
    duration_years: int = Field(gt=0, le=10)
    department_id: int = Field(gt=0)


# =========================================================
# HELPERS
# =========================================================

def verify_department(db: Session, department_id: int):
    department = db.execute(
        text("""
            SELECT department_id, department_name
            FROM departments
            WHERE department_id = :department_id
        """),
        {"department_id": department_id}
    ).mappings().first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    return department


def verify_department_name(
    db: Session,
    department_name: str,
    exclude_id: int | None = None
):
    query = """
        SELECT department_id
        FROM departments
        WHERE LOWER(department_name) = LOWER(:name)
    """

    params = {"name": department_name.strip()}

    if exclude_id is not None:
        query += " AND department_id <> :exclude_id"
        params["exclude_id"] = exclude_id

    if db.execute(text(query), params).first():
        raise HTTPException(
            status_code=409,
            detail="Department name already exists"
        )


def verify_program_code(
    db: Session,
    program_code: str,
    exclude_id: int | None = None
):
    query = """
        SELECT program_id
        FROM programs
        WHERE LOWER(program_code) = LOWER(:code)
    """

    params = {"code": program_code.strip()}

    if exclude_id is not None:
        query += " AND program_id <> :exclude_id"
        params["exclude_id"] = exclude_id

    if db.execute(text(query), params).first():
        raise HTTPException(
            status_code=409,
            detail="Program code already exists"
        )


def normalize_degree_level(value: str) -> str:
    """
    Convert the incoming API value into the exact value
    accepted by the PostgreSQL degree_level constraint.
    """

    normalized = value.strip().upper()

    allowed_levels = {
        "UG": "UG",
        "PG": "PG",
        "PHD": "PhD"
    }

    if normalized not in allowed_levels:
        raise HTTPException(
            status_code=400,
            detail="Program level must be UG, PG, or PhD"
        )

    return allowed_levels[normalized]


# =========================================================
# DEPARTMENT MANAGEMENT
# =========================================================

@router.get("/departments")
def get_departments(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    rows = db.execute(
        text("""
            SELECT
                d.department_id,
                d.department_name,
                COUNT(DISTINCT f.faculty_id) AS total_faculty,
                COUNT(DISTINCT s.student_id) AS total_students,
                COUNT(DISTINCT p.program_id) AS total_programs
            FROM departments d
            LEFT JOIN faculty f
                ON f.department_id = d.department_id
            LEFT JOIN programs p
                ON p.department_id = d.department_id
            LEFT JOIN students s
                ON s.program_id = p.program_id
            GROUP BY
                d.department_id,
                d.department_name
            ORDER BY d.department_name
        """)
    ).mappings().all()

    return {
        "total_departments": len(rows),
        "departments": [dict(row) for row in rows]
    }


@router.get("/departments/{department_id}")
def get_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    department = db.execute(
        text("""
            SELECT
                d.department_id,
                d.department_name,
                COUNT(DISTINCT f.faculty_id) AS total_faculty,
                COUNT(DISTINCT s.student_id) AS total_students,
                COUNT(DISTINCT p.program_id) AS total_programs
            FROM departments d
            LEFT JOIN faculty f
                ON f.department_id = d.department_id
            LEFT JOIN programs p
                ON p.department_id = d.department_id
            LEFT JOIN students s
                ON s.program_id = p.program_id
            WHERE d.department_id = :department_id
            GROUP BY
                d.department_id,
                d.department_name
        """),
        {"department_id": department_id}
    ).mappings().first()

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found"
        )

    return dict(department)


@router.post("/departments")
def create_department(
    data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    name = data.department_name.strip()
    code = data.department_code.strip().upper()

    existing = db.execute(
        text("""
            SELECT department_id
            FROM departments
            WHERE LOWER(department_name) = LOWER(:name)
               OR LOWER(department_code) = LOWER(:code)
        """),
        {
            "name": name,
            "code": code
        }
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Department name or code already exists"
        )

    try:
        result = db.execute(
            text("""
                INSERT INTO departments (
                    department_name,
                    department_code
                )
                VALUES (
                    :name,
                    :code
                )
                RETURNING department_id
            """),
            {
                "name": name,
                "code": code
            }
        )

        department_id = result.scalar_one()
        db.commit()

        return {
            "message": "Department created successfully",
            "department_id": department_id
        }

    except Exception:
        db.rollback()
        raise


@router.put("/departments/{department_id}")
def update_department(
    department_id: int,
    data: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        verify_department(db, department_id)

        name = data.department_name.strip()
        code = data.department_code.strip().upper()

        existing = db.execute(
            text("""
                SELECT department_id
                FROM departments
                WHERE (
                    LOWER(department_name) = LOWER(:name)
                    OR LOWER(department_code) = LOWER(:code)
                )
                AND department_id <> :department_id
            """),
            {
                "name": name,
                "code": code,
                "department_id": department_id
            }
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="Department name or code already exists"
            )

        db.execute(
            text("""
                UPDATE departments
                SET
                    department_name = :name,
                    department_code = :code
                WHERE department_id = :department_id
            """),
            {
                "name": name,
                "code": code,
                "department_id": department_id
            }
        )

        db.commit()

        return {
            "message": "Department updated successfully",
            "department_id": department_id
        }

    except Exception:
        db.rollback()
        raise


@router.delete("/departments/{department_id}")
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    verify_department(db, department_id)

    linked_programs = db.execute(
        text("""
            SELECT COUNT(*)
            FROM programs
            WHERE department_id = :department_id
        """),
        {"department_id": department_id}
    ).scalar_one()

    linked_faculty = db.execute(
        text("""
            SELECT COUNT(*)
            FROM faculty
            WHERE department_id = :department_id
        """),
        {"department_id": department_id}
    ).scalar_one()

    if linked_programs or linked_faculty:
        raise HTTPException(
            status_code=409,
            detail=(
                "Cannot delete department while programs or faculty "
                "members are linked to it."
            )
        )

    try:
        db.execute(
            text("""
                DELETE FROM departments
                WHERE department_id = :department_id
            """),
            {"department_id": department_id}
        )

        db.commit()

        return {
            "message": "Department deleted successfully"
        }

    except Exception:
        db.rollback()
        raise


# =========================================================
# PROGRAM MANAGEMENT
# =========================================================

@router.get("/programs")
def get_programs(
    department_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    rows = db.execute(
        text("""
            SELECT
                p.program_id,
                p.program_name,
                p.program_code,
                p.degree_level AS program_level,
                p.duration_years,
                p.department_id,
                d.department_name,
                COUNT(DISTINCT s.student_id) AS total_students,
                COUNT(DISTINCT c.course_id) AS total_courses
            FROM programs p
            JOIN departments d
                ON d.department_id = p.department_id
            LEFT JOIN students s
                ON s.program_id = p.program_id
            LEFT JOIN courses c
                ON c.program_id = p.program_id
            WHERE (
                CAST(:department_id AS INTEGER) IS NULL
                OR p.department_id = CAST(:department_id AS INTEGER)
            )
            GROUP BY
                p.program_id,
                p.program_name,
                p.program_code,
                p.degree_level,
                p.duration_years,
                p.department_id,
                d.department_name
            ORDER BY
                d.department_name,
                p.program_name
        """),
        {"department_id": department_id}
    ).mappings().all()

    return {
        "total_programs": len(rows),
        "programs": [dict(row) for row in rows]
    }


@router.get("/programs/{program_id}")
def get_program(
    program_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    program = db.execute(
        text("""
            SELECT
                p.program_id,
                p.program_name,
                p.program_code,
                p.degree_level AS program_level,
                p.duration_years,
                p.department_id,
                d.department_name,
                COUNT(DISTINCT s.student_id) AS total_students,
                COUNT(DISTINCT c.course_id) AS total_courses
            FROM programs p
            JOIN departments d
                ON d.department_id = p.department_id
            LEFT JOIN students s
                ON s.program_id = p.program_id
            LEFT JOIN courses c
                ON c.program_id = p.program_id
            WHERE p.program_id = :program_id
            GROUP BY
                p.program_id,
                p.program_name,
                p.program_code,
                p.degree_level,
                p.duration_years,
                p.department_id,
                d.department_name
        """),
        {"program_id": program_id}
    ).mappings().first()

    if not program:
        raise HTTPException(
            status_code=404,
            detail="Program not found"
        )

    return dict(program)


@router.post("/programs")
def create_program(
    data: ProgramCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    verify_department(db, data.department_id)
    verify_program_code(db, data.program_code)

    level = normalize_degree_level(data.program_level)

    try:
        result = db.execute(
            text("""
                INSERT INTO programs (
                    program_name,
                    program_code,
                    degree_level,
                    duration_years,
                    department_id
                )
                VALUES (
                    :name,
                    :code,
                    :level,
                    :duration,
                    :department_id
                )
                RETURNING program_id
            """),
            {
                "name": data.program_name.strip(),
                "code": data.program_code.strip().upper(),
                "level": level,
                "duration": data.duration_years,
                "department_id": data.department_id
            }
        )

        program_id = result.scalar_one()
        db.commit()

        return {
            "message": "Program created successfully",
            "program_id": program_id
        }

    except Exception:
        db.rollback()
        raise


@router.put("/programs/{program_id}")
def update_program(
    program_id: int,
    data: ProgramCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        existing = db.execute(
            text("""
                SELECT program_id
                FROM programs
                WHERE program_id = :program_id
            """),
            {"program_id": program_id}
        ).first()

        if not existing:
            raise HTTPException(
                status_code=404,
                detail="Program not found"
            )

        verify_department(db, data.department_id)

        verify_program_code(
            db,
            data.program_code,
            exclude_id=program_id
        )

        level = normalize_degree_level(data.program_level)

        db.execute(
            text("""
                UPDATE programs
                SET
                    program_name = :name,
                    program_code = :code,
                    degree_level = :level,
                    duration_years = :duration,
                    department_id = :department_id
                WHERE program_id = :program_id
            """),
            {
                "name": data.program_name.strip(),
                "code": data.program_code.strip().upper(),
                "level": level,
                "duration": data.duration_years,
                "department_id": data.department_id,
                "program_id": program_id
            }
        )

        db.commit()

        return {
            "message": "Program updated successfully",
            "program_id": program_id
        }

    except Exception:
        db.rollback()
        raise


@router.delete("/programs/{program_id}")
def delete_program(
    program_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    existing = db.execute(
        text("""
            SELECT program_id
            FROM programs
            WHERE program_id = :program_id
        """),
        {"program_id": program_id}
    ).first()

    if not existing:
        raise HTTPException(
            status_code=404,
            detail="Program not found"
        )

    # Check all known tables referencing programs.

    linked_students = db.execute(
        text("""
            SELECT COUNT(*)
            FROM students
            WHERE program_id = :program_id
        """),
        {"program_id": program_id}
    ).scalar_one()

    linked_courses = db.execute(
        text("""
            SELECT COUNT(*)
            FROM courses
            WHERE program_id = :program_id
        """),
        {"program_id": program_id}
    ).scalar_one()

    linked_applications = db.execute(
        text("""
            SELECT COUNT(*)
            FROM student_applications
            WHERE program_id = :program_id
        """),
        {"program_id": program_id}
    ).scalar_one()

    linked_counters = db.execute(
        text("""
            SELECT COUNT(*)
            FROM roll_number_counters
            WHERE program_id = :program_id
        """),
        {"program_id": program_id}
    ).scalar_one()

    if (
        linked_students
        or linked_courses
        or linked_applications
        or linked_counters
    ):
        raise HTTPException(
            status_code=409,
            detail=(
                "Cannot delete program because students, courses, "
                "applications, or roll number counters are linked to it."
            )
        )

    try:
        db.execute(
            text("""
                DELETE FROM programs
                WHERE program_id = :program_id
            """),
            {"program_id": program_id}
        )

        db.commit()

        return {
            "message": "Program deleted successfully"
        }

    except Exception:
        db.rollback()
        raise
