
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


# --------------------------------------------------
# DASHBOARD STATISTICS
# --------------------------------------------------

@router.get("/stats")
def get_dashboard_stats(
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    queries = {
        "students": "SELECT COUNT(*) FROM students",
        "faculty": "SELECT COUNT(*) FROM faculty",
        "departments": "SELECT COUNT(*) FROM departments",
        "programs": "SELECT COUNT(*) FROM programs",
        "courses": "SELECT COUNT(*) FROM courses",
        "classrooms": "SELECT COUNT(*) FROM classrooms",
        "examinations": "SELECT COUNT(*) FROM examinations",
        "resources": "SELECT COUNT(*) FROM resources"
    }

    stats = {}

    for name, query in queries.items():
        stats[name] = db.execute(text(query)).scalar() or 0

    return stats


# --------------------------------------------------
# DEPARTMENT-WISE STUDENT DISTRIBUTION
# --------------------------------------------------

@router.get("/departments")
def get_department_stats(
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    query = text("""
        SELECT
            d.department_name AS name,
            COUNT(s.student_id)::int AS value
        FROM departments d
        LEFT JOIN programs p
            ON d.department_id = p.department_id
        LEFT JOIN students s
            ON p.program_id = s.program_id
        GROUP BY
            d.department_id,
            d.department_name
        ORDER BY d.department_name
    """)

    result = db.execute(query).mappings().all()

    return [dict(row) for row in result]


# --------------------------------------------------
# MONTHLY STUDENT ENROLLMENT
# --------------------------------------------------

@router.get("/enrollment")
def get_enrollment_stats(
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    query = text("""
        SELECT
            TO_CHAR(
                DATE_TRUNC('month', admission_date),
                'Mon YYYY'
            ) AS month,
            COUNT(*)::int AS students
        FROM students
        GROUP BY DATE_TRUNC('month', admission_date)
        ORDER BY DATE_TRUNC('month', admission_date)
    """)

    result = db.execute(query).mappings().all()

    return [dict(row) for row in result]


# --------------------------------------------------
# TIMETABLE INFORMATION
# --------------------------------------------------

@router.get("/timetable")
def get_timetable(
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    query = text("""
        SELECT
            course_code,
            course_name,
            CONCAT(
                faculty_first_name,
                ' ',
                faculty_last_name
            ) AS faculty_name,
            day_of_week,
            TO_CHAR(start_time, 'HH12:MI AM') AS start_time,
            TO_CHAR(end_time, 'HH12:MI AM') AS end_time,
            room_number,
            building_name
        FROM timetable_details
        ORDER BY day_of_week, start_time
    """)

    result = db.execute(query).mappings().all()

    return [dict(row) for row in result]


# --------------------------------------------------
# CLASSROOM UTILIZATION
# --------------------------------------------------

@router.get("/classrooms")
def get_classroom_stats(
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    query = text("""
        SELECT
            COUNT(*)::int AS total_classrooms,
            COALESCE(SUM(capacity), 0)::int AS total_capacity,
            COUNT(*) FILTER (
                WHERE room_type = 'Classroom'
            )::int AS classrooms,
            COUNT(*) FILTER (
                WHERE room_type = 'Laboratory'
            )::int AS laboratories
        FROM classrooms
    """)

    result = db.execute(query).mappings().first()

    return dict(result)
