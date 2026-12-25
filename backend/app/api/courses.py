
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles
from app.algorithms.course_topological_sort import (
    topological_sort_courses
)


router = APIRouter(
    prefix="/courses",
    tags=["Course Management"]
)


# ---------------------------------------------------------
# SCHEMAS
# ---------------------------------------------------------

class CourseCreate(BaseModel):
    course_code: str = Field(min_length=2, max_length=20)
    course_name: str = Field(min_length=2, max_length=150)
    credits: int = Field(gt=0, le=10)
    semester: int = Field(gt=0, le=12)
    program_id: int = Field(gt=0)
    faculty_id: int | None = Field(default=None, gt=0)


class CourseUpdate(CourseCreate):
    pass


class CoursePrerequisiteCreate(BaseModel):
    prerequisite_course_id: int = Field(gt=0)


# ---------------------------------------------------------
# HELPERS
# ---------------------------------------------------------

def verify_program(db: Session, program_id: int):
    program = db.execute(
        text("""
            SELECT program_id, program_name, department_id
            FROM programs
            WHERE program_id = :program_id
        """),
        {"program_id": program_id}
    ).mappings().first()

    if not program:
        raise HTTPException(
            status_code=404,
            detail="Program not found"
        )

    return program


def verify_faculty_assignment(
    db: Session,
    faculty_id: int | None,
    program_id: int
):
    if faculty_id is None:
        return

    faculty = db.execute(
        text("""
            SELECT faculty_id, department_id
            FROM faculty
            WHERE faculty_id = :faculty_id
        """),
        {"faculty_id": faculty_id}
    ).mappings().first()

    if not faculty:
        raise HTTPException(
            status_code=404,
            detail="Faculty member not found"
        )

    program = verify_program(db, program_id)

    if faculty["department_id"] != program["department_id"]:
        raise HTTPException(
            status_code=400,
            detail=(
                "Faculty member and program must belong "
                "to the same department"
            )
        )


def verify_course_code(
    db: Session,
    course_code: str,
    exclude_course_id: int | None = None
):
    query = """
        SELECT course_id
        FROM courses
        WHERE LOWER(course_code) = LOWER(:course_code)
    """

    params = {
        "course_code": course_code.strip()
    }

    if exclude_course_id is not None:
        query += " AND course_id <> :course_id"
        params["course_id"] = exclude_course_id

    existing = db.execute(
        text(query),
        params
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A course with this course code already exists"
        )


def get_program_course_graph(db: Session, program_id: int):
    """
    Retrieve all courses and prerequisite relationships
    belonging to a program.
    """

    courses = db.execute(
        text("""
            SELECT
                course_id,
                course_code,
                course_name,
                semester
            FROM courses
            WHERE program_id = :program_id
        """),
        {"program_id": program_id}
    ).mappings().all()

    relationships = db.execute(
        text("""
            SELECT
                cp.course_id,
                cp.prerequisite_course_id
            FROM course_prerequisites cp
            JOIN courses dependent
                ON dependent.course_id = cp.course_id
            WHERE dependent.program_id = :program_id
        """),
        {"program_id": program_id}
    ).mappings().all()

    prerequisite_pairs = [
        (
            row["course_id"],
            row["prerequisite_course_id"]
        )
        for row in relationships
    ]

    return courses, prerequisite_pairs


# ---------------------------------------------------------
# COURSE OPTIONS
# ---------------------------------------------------------

@router.get("/options")
def get_course_options(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    programs = db.execute(
        text("""
            SELECT
                p.program_id,
                p.program_name,
                p.program_code,
                p.department_id,
                d.department_name
            FROM programs p
            JOIN departments d
                ON d.department_id = p.department_id
            ORDER BY d.department_name, p.program_name
        """)
    ).mappings().all()

    faculty = db.execute(
        text("""
            SELECT
                f.faculty_id,
                f.employee_id,
                f.first_name,
                f.last_name,
                f.designation,
                f.department_id,
                d.department_name
            FROM faculty f
            JOIN departments d
                ON d.department_id = f.department_id
            ORDER BY f.first_name, f.last_name
        """)
    ).mappings().all()

    return {
        "programs": [dict(row) for row in programs],
        "faculty": [dict(row) for row in faculty]
    }


# ---------------------------------------------------------
# COURSE PREREQUISITE MANAGEMENT
# ---------------------------------------------------------

@router.get("/{course_id}/prerequisites")
def get_course_prerequisites(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    course = db.execute(
        text("""
            SELECT course_id
            FROM courses
            WHERE course_id = :course_id
        """),
        {"course_id": course_id}
    ).first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    rows = db.execute(
        text("""
            SELECT
                cp.prerequisite_id,
                cp.course_id,
                pc.course_id AS prerequisite_course_id,
                pc.course_code AS prerequisite_course_code,
                pc.course_name AS prerequisite_course_name,
                pc.semester AS prerequisite_semester
            FROM course_prerequisites cp
            JOIN courses pc
                ON pc.course_id = cp.prerequisite_course_id
            WHERE cp.course_id = :course_id
            ORDER BY pc.semester, pc.course_code
        """),
        {"course_id": course_id}
    ).mappings().all()

    return {
        "course_id": course_id,
        "total_prerequisites": len(rows),
        "prerequisites": [dict(row) for row in rows]
    }


@router.post("/{course_id}/prerequisites")
def add_course_prerequisite(
    course_id: int,
    data: CoursePrerequisiteCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        # Find dependent course
        course = db.execute(
            text("""
                SELECT course_id, program_id, semester
                FROM courses
                WHERE course_id = :course_id
            """),
            {"course_id": course_id}
        ).mappings().first()

        if not course:
            raise HTTPException(
                status_code=404,
                detail="Course not found"
            )

        # Find prerequisite course
        prerequisite = db.execute(
            text("""
                SELECT course_id, program_id, semester
                FROM courses
                WHERE course_id = :prerequisite_id
            """),
            {
                "prerequisite_id": data.prerequisite_course_id
            }
        ).mappings().first()

        if not prerequisite:
            raise HTTPException(
                status_code=404,
                detail="Prerequisite course not found"
            )

        # Both courses must belong to the same program
        if course["program_id"] != prerequisite["program_id"]:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Both courses must belong to "
                    "the same program"
                )
            )

        # Prerequisite cannot be from a later semester
        if prerequisite["semester"] > course["semester"]:
            raise HTTPException(
                status_code=400,
                detail=(
                    "A prerequisite cannot belong "
                    "to a later semester"
                )
            )

        # Check duplicate relationship
        existing = db.execute(
            text("""
                SELECT prerequisite_id
                FROM course_prerequisites
                WHERE course_id = :course_id
                  AND prerequisite_course_id = :prerequisite_id
            """),
            {
                "course_id": course_id,
                "prerequisite_id": data.prerequisite_course_id
            }
        ).first()

        if existing:
            raise HTTPException(
                status_code=409,
                detail="This prerequisite is already assigned"
            )

        # Insert prerequisite relationship
        db.execute(
            text("""
                INSERT INTO course_prerequisites (
                    course_id,
                    prerequisite_course_id
                )
                VALUES (
                    :course_id,
                    :prerequisite_id
                )
            """),
            {
                "course_id": course_id,
                "prerequisite_id": data.prerequisite_course_id
            }
        )

        # Validate the complete dependency graph
        courses, prerequisite_pairs = get_program_course_graph(
            db,
            course["program_id"]
        )

        try:
            topological_sort_courses(
                courses,
                prerequisite_pairs
            )

        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Circular course prerequisites detected. "
                    "This relationship cannot be added."
                )
            )

        db.commit()

        return {
            "message": "Course prerequisite added successfully",
            "course_id": course_id,
            "prerequisite_course_id": data.prerequisite_course_id
        }

    except Exception:
        db.rollback()
        raise


@router.delete(
    "/{course_id}/prerequisites/{prerequisite_course_id}"
)
def delete_course_prerequisite(
    course_id: int,
    prerequisite_course_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        result = db.execute(
            text("""
                DELETE FROM course_prerequisites
                WHERE course_id = :course_id
                  AND prerequisite_course_id = :prerequisite_id
                RETURNING prerequisite_id
            """),
            {
                "course_id": course_id,
                "prerequisite_id": prerequisite_course_id
            }
        ).first()

        if not result:
            raise HTTPException(
                status_code=404,
                detail="Prerequisite relationship not found"
            )

        db.commit()

        return {
            "message": "Course prerequisite removed successfully"
        }

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# GENERATE COURSE SEQUENCE
# ---------------------------------------------------------

@router.get("/programs/{program_id}/sequence")
def get_course_sequence(
    program_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    verify_program(db, program_id)

    courses, prerequisite_pairs = get_program_course_graph(
        db,
        program_id
    )

    try:
        ordered_courses = topological_sort_courses(
            courses,
            prerequisite_pairs
        )

    except ValueError:
        raise HTTPException(
            status_code=409,
            detail="Circular course prerequisites detected"
        )

    return {
        "program_id": program_id,
        "total_courses": len(ordered_courses),
        "course_sequence": [
            {
                "sequence": index + 1,
                **course
            }
            for index, course in enumerate(ordered_courses)
        ]
    }


# ---------------------------------------------------------
# LIST ALL COURSES
# ---------------------------------------------------------

@router.get("/")
def get_courses(
    program_id: int | None = None,
    semester: int | None = None,
    faculty_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    query = """
        SELECT
            c.course_id,
            c.course_code,
            c.course_name,
            c.credits,
            c.semester,
            c.program_id,
            p.program_name,
            p.program_code,
            p.department_id,
            d.department_name,
            c.faculty_id,
            f.employee_id,
            f.first_name AS faculty_first_name,
            f.last_name AS faculty_last_name,
            f.designation AS faculty_designation,
            (
                SELECT COUNT(*)
                FROM course_enrollments ce
                WHERE ce.course_id = c.course_id
            ) AS enrolled_students
        FROM courses c
        JOIN programs p
            ON p.program_id = c.program_id
        JOIN departments d
            ON d.department_id = p.department_id
        LEFT JOIN faculty f
            ON f.faculty_id = c.faculty_id
        WHERE 1=1
    """

    params = {}

    if program_id is not None:
        query += " AND c.program_id = :program_id"
        params["program_id"] = program_id

    if semester is not None:
        query += " AND c.semester = :semester"
        params["semester"] = semester

    if faculty_id is not None:
        query += " AND c.faculty_id = :faculty_id"
        params["faculty_id"] = faculty_id

    query += """
        ORDER BY
            p.program_name,
            c.semester,
            c.course_code
    """

    rows = db.execute(
        text(query),
        params
    ).mappings().all()

    return {
        "total_courses": len(rows),
        "courses": [dict(row) for row in rows]
    }


# ---------------------------------------------------------
# GET ONE COURSE
# ---------------------------------------------------------

@router.get("/{course_id}")
def get_course(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    course = db.execute(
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
                p.department_id,
                d.department_name,
                c.faculty_id,
                f.employee_id,
                f.first_name AS faculty_first_name,
                f.last_name AS faculty_last_name,
                f.designation AS faculty_designation,
                (
                    SELECT COUNT(*)
                    FROM course_enrollments ce
                    WHERE ce.course_id = c.course_id
                ) AS enrolled_students
            FROM courses c
            JOIN programs p
                ON p.program_id = c.program_id
            JOIN departments d
                ON d.department_id = p.department_id
            LEFT JOIN faculty f
                ON f.faculty_id = c.faculty_id
            WHERE c.course_id = :course_id
        """),
        {"course_id": course_id}
    ).mappings().first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    return dict(course)


# ---------------------------------------------------------
# CREATE COURSE
# ---------------------------------------------------------

@router.post("/")
def create_course(
    data: CourseCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        verify_course_code(db, data.course_code)

        verify_program(db, data.program_id)

        verify_faculty_assignment(
            db,
            data.faculty_id,
            data.program_id
        )

        result = db.execute(
            text("""
                INSERT INTO courses (
                    course_code,
                    course_name,
                    credits,
                    semester,
                    program_id,
                    faculty_id
                )
                VALUES (
                    :course_code,
                    :course_name,
                    :credits,
                    :semester,
                    :program_id,
                    :faculty_id
                )
                RETURNING course_id
            """),
            {
                "course_code": data.course_code.strip(),
                "course_name": data.course_name.strip(),
                "credits": data.credits,
                "semester": data.semester,
                "program_id": data.program_id,
                "faculty_id": data.faculty_id
            }
        )

        course_id = result.scalar_one()
        db.commit()

        return {
            "message": "Course created successfully",
            "course_id": course_id
        }

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# UPDATE COURSE
# ---------------------------------------------------------

@router.put("/{course_id}")
def update_course(
    course_id: int,
    data: CourseUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    try:
        existing = db.execute(
            text("""
                SELECT course_id
                FROM courses
                WHERE course_id = :course_id
            """),
            {"course_id": course_id}
        ).first()

        if not existing:
            raise HTTPException(
                status_code=404,
                detail="Course not found"
            )

        verify_course_code(
            db,
            data.course_code,
            exclude_course_id=course_id
        )

        verify_program(db, data.program_id)

        verify_faculty_assignment(
            db,
            data.faculty_id,
            data.program_id
        )

        db.execute(
            text("""
                UPDATE courses
                SET
                    course_code = :course_code,
                    course_name = :course_name,
                    credits = :credits,
                    semester = :semester,
                    program_id = :program_id,
                    faculty_id = :faculty_id
                WHERE course_id = :course_id
            """),
            {
                "course_id": course_id,
                "course_code": data.course_code.strip(),
                "course_name": data.course_name.strip(),
                "credits": data.credits,
                "semester": data.semester,
                "program_id": data.program_id,
                "faculty_id": data.faculty_id
            }
        )

        db.commit()

        return {
            "message": "Course updated successfully",
            "course_id": course_id
        }

    except Exception:
        db.rollback()
        raise


# ---------------------------------------------------------
# DELETE COURSE
# ---------------------------------------------------------

@router.delete("/{course_id}")
def delete_course(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_roles("Admin"))
):
    existing = db.execute(
        text("""
            SELECT course_id
            FROM courses
            WHERE course_id = :course_id
        """),
        {"course_id": course_id}
    ).first()

    if not existing:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    linked_records = [
        ("course_enrollments", "course_id"),
        ("timetables", "course_id"),
        ("attendance", "course_id"),
        ("examinations", "course_id")
    ]

    for table, column in linked_records:
        count = db.execute(
            text(f"""
                SELECT COUNT(*)
                FROM {table}
                WHERE {column} = :course_id
            """),
            {"course_id": course_id}
        ).scalar()

        if count and count > 0:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"Cannot delete this course because it has "
                    f"linked records in {table}. Consider keeping "
                    f"the course instead."
                )
            )

    try:
        db.execute(
            text("""
                DELETE FROM courses
                WHERE course_id = :course_id
            """),
            {"course_id": course_id}
        )

        db.commit()

        return {
            "message": "Course deleted successfully",
            "course_id": course_id
        }

    except Exception:
        db.rollback()
        raise
