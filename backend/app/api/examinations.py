
from datetime import date, time, timedelta, datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles
from app.utils.exam_graph_coloring import (
    color_graph_backtracking,
    allocate_rooms_backtracking
)


router = APIRouter(
    prefix="/examinations",
    tags=["Examination Management"]
)


# =========================================================
# EXAMINATION TYPES AND DURATIONS
# =========================================================

ExaminationType = Literal[
    "CA1",
    "CA2",
    "CA3",
    "Midterm",
    "Endterm",
    "Internal",
    "End Semester",
    "Practical"
]

EXAMINATION_DURATIONS = {
    "CA1": 60,
    "CA2": 60,
    "CA3": 60,
    "Midterm": 90,
    "Endterm": 180,

    # Legacy values
    "Internal": 60,
    "End Semester": 180,
    "Practical": 60
}


def get_exam_duration(examination_type: str) -> int:
    duration = EXAMINATION_DURATIONS.get(examination_type)

    if duration is None:
        raise HTTPException(
            status_code=400,
            detail="Unsupported examination type"
        )

    return duration


def calculate_end_time(
    examination_type: str,
    start_time: time
) -> time:
    duration = get_exam_duration(examination_type)

    start_datetime = datetime.combine(date.min, start_time)
    end_datetime = start_datetime + timedelta(minutes=duration)

    if end_datetime.date() != date.min:
        raise HTTPException(
            status_code=400,
            detail="Examination cannot extend beyond midnight"
        )

    return end_datetime.time()


# =========================================================
# PYDANTIC SCHEMAS
# =========================================================

class ExaminationCreate(BaseModel):
    # Examination name is generated automatically.
    examination_type: ExaminationType
    academic_year: str = Field(min_length=4, max_length=20)
    program_id: int = Field(gt=0)
    semester: int = Field(gt=0, le=12)
    start_date: date
    end_date: date


class ExaminationUpdate(ExaminationCreate):
    pass


class ScheduleCreate(BaseModel):
    course_id: int = Field(gt=0)
    classroom_id: int = Field(gt=0)
    exam_date: date
    start_time: time
    end_time: time | None = None


class ScheduleUpdate(ScheduleCreate):
    pass


class BulkScheduleCreate(BaseModel):
    schedules: list[ScheduleCreate] = Field(min_length=1)


class ExamSession(BaseModel):
    label: str = Field(min_length=1, max_length=50)
    start_time: time
    end_time: time | None = None


class AutoScheduleRequest(BaseModel):
    include_weekends: bool = False

    sessions: list[ExamSession] = Field(
        default_factory=lambda: [
            ExamSession(label="Morning", start_time=time(9, 0)),
            ExamSession(label="Afternoon", start_time=time(13, 0))
        ],
        min_length=1
    )


# =========================================================
# COMMON HELPERS
# =========================================================

def get_examination(db: Session, examination_id: int):
    examination = db.execute(
        text("""
            SELECT *
            FROM examinations
            WHERE examination_id = :examination_id
        """),
        {"examination_id": examination_id}
    ).mappings().first()

    if not examination:
        raise HTTPException(
            status_code=404,
            detail="Examination not found"
        )

    return examination


def get_schedule(db: Session, schedule_id: int):
    schedule = db.execute(
        text("""
            SELECT *
            FROM exam_schedules
            WHERE exam_schedule_id = :schedule_id
        """),
        {"schedule_id": schedule_id}
    ).mappings().first()

    if not schedule:
        raise HTTPException(
            status_code=404,
            detail="Examination schedule not found"
        )

    return schedule


def ensure_draft(db: Session, examination_id: int):
    examination = get_examination(db, examination_id)

    if examination["schedule_status"] == "Published":
        raise HTTPException(
            status_code=409,
            detail="Unpublish this examination before making changes."
        )

    return examination


def validate_examination_dates(start_date: date, end_date: date):
    if end_date < start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be earlier than start date"
        )


def validate_program(db: Session, program_id: int):
    program = db.execute(
        text("""
            SELECT program_id, program_name, program_code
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


def generate_examination_name(
    db: Session,
    examination_type: str,
    program_id: int,
    semester: int,
    academic_year: str
) -> str:
    program = validate_program(db, program_id)

    program_code = (
        program["program_code"]
        or program["program_name"]
    )

    return (
        f"{examination_type} - {program_code} - "
        f"Semester {semester} - {academic_year}"
    )


def get_program_courses(
    db: Session,
    program_id: int,
    semester: int
):
    return db.execute(
        text("""
            SELECT
                c.course_id,
                c.course_code,
                c.course_name,
                c.credits,
                c.semester,
                c.program_id
            FROM courses c
            WHERE c.program_id = :program_id
              AND c.semester = :semester
            ORDER BY c.course_code
        """),
        {
            "program_id": program_id,
            "semester": semester
        }
    ).mappings().all()


def get_course_students(db: Session, course_id: int):
    return db.execute(
        text("""
            SELECT
                s.student_id,
                s.registration_number,
                s.first_name,
                s.last_name
            FROM course_enrollments ce
            JOIN students s
                ON s.student_id = ce.student_id
            WHERE ce.course_id = :course_id
              AND ce.status = 'Enrolled'
            ORDER BY
                s.registration_number NULLS LAST,
                s.student_id
        """),
        {"course_id": course_id}
    ).mappings().all()


def get_student_count(db: Session, course_id: int):
    return db.execute(
        text("""
            SELECT COUNT(*)
            FROM course_enrollments
            WHERE course_id = :course_id
              AND status = 'Enrolled'
        """),
        {"course_id": course_id}
    ).scalar_one()


def get_exam_rooms(db: Session):
    return db.execute(
        text("""
            SELECT
                cl.classroom_id,
                cl.room_number,
                cl.room_type,
                cl.capacity,
                cl.floor_number,
                cl.room_purpose,
                cl.building_id,
                b.building_name,
                b.building_code
            FROM classrooms cl
            JOIN buildings b
                ON b.building_id = cl.building_id
            WHERE cl.room_purpose IN ('Examination', 'Both')
              AND cl.capacity > 0
            ORDER BY
                CASE
                    WHEN cl.room_purpose = 'Examination' THEN 1
                    ELSE 2
                END,
                cl.capacity DESC,
                cl.room_number
        """)
    ).mappings().all()


# =========================================================
# ROOM AND STUDENT ALLOCATION
# =========================================================

def create_room_allocation(
    db: Session,
    exam_schedule_id: int,
    classroom_id: int,
    students
):
    if not students:
        raise HTTPException(
            status_code=400,
            detail="Cannot create an empty room allocation"
        )

    allocation_id = db.execute(
        text("""
            INSERT INTO exam_schedule_rooms (
                exam_schedule_id,
                classroom_id,
                allocated_students
            )
            VALUES (
                :exam_schedule_id,
                :classroom_id,
                :allocated_students
            )
            RETURNING room_allocation_id
        """),
        {
            "exam_schedule_id": exam_schedule_id,
            "classroom_id": classroom_id,
            "allocated_students": len(students)
        }
    ).scalar_one()

    db.execute(
        text("""
            INSERT INTO exam_student_room_assignments (
                exam_schedule_id,
                room_allocation_id,
                student_id
            )
            VALUES (
                :exam_schedule_id,
                :room_allocation_id,
                :student_id
            )
        """),
        [
            {
                "exam_schedule_id": exam_schedule_id,
                "room_allocation_id": allocation_id,
                "student_id": student["student_id"]
            }
            for student in students
        ]
    )

    return allocation_id


# =========================================================
# CONFLICT CHECKS
# =========================================================

def is_exam_room_available(
    db: Session,
    classroom_id: int,
    exam_date: date,
    start_time: time,
    end_time: time,
    exclude_schedule_id: int | None = None
):
    conflict = db.execute(
        text("""
            SELECT es.exam_schedule_id
            FROM exam_schedules es
            WHERE es.exam_date = :exam_date
              AND es.start_time < :end_time
              AND es.end_time > :start_time
              AND (
                    es.classroom_id = :classroom_id
                    OR EXISTS (
                        SELECT 1
                        FROM exam_schedule_rooms er
                        WHERE er.exam_schedule_id = es.exam_schedule_id
                          AND er.classroom_id = :classroom_id
                    )
              )
              AND (
                    CAST(:exclude_id AS INTEGER) IS NULL
                    OR es.exam_schedule_id <> :exclude_id
              )
            LIMIT 1
        """),
        {
            "classroom_id": classroom_id,
            "exam_date": exam_date,
            "start_time": start_time,
            "end_time": end_time,
            "exclude_id": exclude_schedule_id
        }
    ).first()

    return conflict is None


def has_student_exam_conflict(
    db: Session,
    course_id: int,
    exam_date: date,
    start_time: time,
    end_time: time,
    exclude_schedule_id: int | None = None
):
    conflict = db.execute(
        text("""
            SELECT es.exam_schedule_id
            FROM exam_schedules es
            JOIN course_enrollments existing_enrollment
                ON existing_enrollment.course_id = es.course_id
               AND existing_enrollment.status = 'Enrolled'
            JOIN course_enrollments new_enrollment
                ON new_enrollment.student_id =
                   existing_enrollment.student_id
               AND new_enrollment.course_id = :course_id
               AND new_enrollment.status = 'Enrolled'
            WHERE es.exam_date = :exam_date
              AND es.start_time < :end_time
              AND es.end_time > :start_time
              AND (
                    CAST(:exclude_id AS INTEGER) IS NULL
                    OR es.exam_schedule_id <> :exclude_id
              )
            LIMIT 1
        """),
        {
            "course_id": course_id,
            "exam_date": exam_date,
            "start_time": start_time,
            "end_time": end_time,
            "exclude_id": exclude_schedule_id
        }
    ).first()

    return conflict is not None


def get_available_rooms_for_session(
    db: Session,
    rooms,
    exam_date: date,
    start_time: time,
    end_time: time,
    required_capacity: int
):
    selected_rooms = []
    available_capacity = 0

    for room in rooms:
        if not is_exam_room_available(
            db,
            room["classroom_id"],
            exam_date,
            start_time,
            end_time
        ):
            continue

        selected_rooms.append(room)
        available_capacity += room["capacity"]

        if available_capacity >= required_capacity:
            break

    if available_capacity < required_capacity:
        return None

    return selected_rooms


def generate_exam_dates(
    start_date: date,
    end_date: date,
    include_weekends: bool
):
    dates = []
    current_date = start_date

    while current_date <= end_date:
        if include_weekends or current_date.weekday() < 5:
            dates.append(current_date)

        current_date += timedelta(days=1)

    return dates


# =========================================================
# SCHEDULE VALIDATION
# =========================================================

def validate_schedule(
    db: Session,
    examination_id: int,
    payload: ScheduleCreate | ScheduleUpdate,
    exclude_schedule_id: int | None = None
):
    examination = ensure_draft(db, examination_id)

    if not (
        examination["start_date"]
        <= payload.exam_date
        <= examination["end_date"]
    ):
        raise HTTPException(
            status_code=400,
            detail="Exam date must be within the examination date range"
        )

    actual_end_time = calculate_end_time(
        examination["examination_type"],
        payload.start_time
    )

    course = db.execute(
        text("""
            SELECT
                course_id,
                course_code,
                course_name,
                semester,
                program_id
            FROM courses
            WHERE course_id = :course_id
        """),
        {"course_id": payload.course_id}
    ).mappings().first()

    if not course:
        raise HTTPException(
            status_code=404,
            detail="Course not found"
        )

    if course["program_id"] != examination["program_id"]:
        raise HTTPException(
            status_code=400,
            detail="Course does not belong to the examination program"
        )

    if course["semester"] != examination["semester"]:
        raise HTTPException(
            status_code=400,
            detail="Course semester does not match examination semester"
        )

    classroom = db.execute(
        text("""
            SELECT
                classroom_id,
                room_number,
                building_id,
                room_type,
                capacity,
                room_purpose
            FROM classrooms
            WHERE classroom_id = :classroom_id
        """),
        {"classroom_id": payload.classroom_id}
    ).mappings().first()

    if not classroom:
        raise HTTPException(
            status_code=404,
            detail="Classroom not found"
        )

    if classroom["room_purpose"] not in ("Examination", "Both"):
        raise HTTPException(
            status_code=400,
            detail="This classroom is not designated for examinations"
        )

    students = get_course_students(db, payload.course_id)

    if not students:
        raise HTTPException(
            status_code=400,
            detail="No active enrolled students found for this course"
        )

    if len(students) > classroom["capacity"]:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Room capacity is insufficient. Enrolled students: "
                f"{len(students)}, room capacity: {classroom['capacity']}. "
                "Use automatic scheduling for multiple rooms."
            )
        )

    if not is_exam_room_available(
        db,
        payload.classroom_id,
        payload.exam_date,
        payload.start_time,
        actual_end_time,
        exclude_schedule_id
    ):
        raise HTTPException(
            status_code=409,
            detail="Classroom is already allocated during this time"
        )

    course_conflict = db.execute(
        text("""
            SELECT exam_schedule_id
            FROM exam_schedules
            WHERE examination_id = :examination_id
              AND course_id = :course_id
              AND (
                    CAST(:exclude_id AS INTEGER) IS NULL
                    OR exam_schedule_id <> :exclude_id
              )
            LIMIT 1
        """),
        {
            "examination_id": examination_id,
            "course_id": payload.course_id,
            "exclude_id": exclude_schedule_id
        }
    ).first()

    if course_conflict:
        raise HTTPException(
            status_code=409,
            detail="This course is already scheduled for this examination"
        )

    if has_student_exam_conflict(
        db,
        payload.course_id,
        payload.exam_date,
        payload.start_time,
        actual_end_time,
        exclude_schedule_id
    ):
        raise HTTPException(
            status_code=409,
            detail="One or more students have an overlapping examination"
        )

    return course, classroom, students, actual_end_time


# =========================================================
# SCHEDULE RESPONSE
# =========================================================

def schedule_response(db: Session, examination_id: int):
    schedules = db.execute(
        text("""
            SELECT
                es.exam_schedule_id,
                es.examination_id,
                es.course_id,
                es.classroom_id,
                es.exam_date,
                es.start_time::TEXT AS start_time,
                es.end_time::TEXT AS end_time,
                c.course_code,
                c.course_name,
                c.semester,
                e.examination_type,
                p.program_name,
                p.program_code,
                cl.room_number,
                cl.room_type,
                cl.capacity AS primary_room_capacity,
                cl.floor_number,
                b.building_name,
                b.building_code
            FROM exam_schedules es
            JOIN examinations e
                ON e.examination_id = es.examination_id
            JOIN courses c
                ON c.course_id = es.course_id
            JOIN programs p
                ON p.program_id = c.program_id
            JOIN classrooms cl
                ON cl.classroom_id = es.classroom_id
            JOIN buildings b
                ON b.building_id = cl.building_id
            WHERE es.examination_id = :examination_id
            ORDER BY es.exam_date, es.start_time, c.course_code
        """),
        {"examination_id": examination_id}
    ).mappings().all()

    result = []

    for row in schedules:
        item = dict(row)

        item["duration_minutes"] = get_exam_duration(
            item["examination_type"]
        )

        allocations = db.execute(
            text("""
                SELECT
                    er.room_allocation_id,
                    er.classroom_id,
                    er.allocated_students,
                    cl.room_number,
                    cl.room_type,
                    cl.room_purpose,
                    cl.capacity,
                    cl.floor_number,
                    b.building_name,
                    b.building_code,
                    (
                        SELECT COUNT(*)
                        FROM exam_student_room_assignments a
                        WHERE a.room_allocation_id = er.room_allocation_id
                    ) AS actual_assigned_students
                FROM exam_schedule_rooms er
                JOIN classrooms cl
                    ON cl.classroom_id = er.classroom_id
                JOIN buildings b
                    ON b.building_id = cl.building_id
                WHERE er.exam_schedule_id = :schedule_id
                ORDER BY cl.room_number
            """),
            {"schedule_id": item["exam_schedule_id"]}
        ).mappings().all()

        item["room_allocations"] = [
            dict(room) for room in allocations
        ]

        item["total_allocated_students"] = sum(
            room["allocated_students"] for room in allocations
        )

        result.append(item)

    return result


# =========================================================
# PUBLISH VALIDATION
# =========================================================

def validate_before_publish(
    db: Session,
    examination_id: int
):
    examination = get_examination(db, examination_id)

    expected_courses = get_program_courses(
        db,
        examination["program_id"],
        examination["semester"]
    )

    schedules = db.execute(
        text("""
            SELECT
                es.exam_schedule_id,
                es.course_id,
                es.classroom_id,
                es.exam_date,
                es.start_time,
                es.end_time,
                c.course_code,
                c.program_id,
                c.semester
            FROM exam_schedules es
            JOIN courses c ON c.course_id = es.course_id
            WHERE es.examination_id = :examination_id
        """),
        {"examination_id": examination_id}
    ).mappings().all()

    scheduled_ids = [row["course_id"] for row in schedules]
    expected_ids = {row["course_id"] for row in expected_courses}

    if len(scheduled_ids) != len(set(scheduled_ids)):
        raise HTTPException(
            status_code=409,
            detail="A course has been scheduled more than once"
        )

    missing = expected_ids - set(scheduled_ids)
    unexpected = set(scheduled_ids) - expected_ids

    if missing:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot publish. Missing course IDs: {sorted(missing)}"
        )

    if unexpected:
        raise HTTPException(
            status_code=409,
            detail="A scheduled course does not belong to this examination"
        )

    if len(schedules) != len(expected_courses):
        raise HTTPException(
            status_code=409,
            detail="Schedule count does not match expected course count"
        )

    for schedule in schedules:
        schedule_id = schedule["exam_schedule_id"]
        course_id = schedule["course_id"]

        if not (
            examination["start_date"]
            <= schedule["exam_date"]
            <= examination["end_date"]
        ):
            raise HTTPException(
                status_code=409,
                detail=f"{schedule['course_code']} is outside the examination period"
            )

        expected_end = calculate_end_time(
            examination["examination_type"],
            schedule["start_time"]
        )

        if schedule["end_time"] != expected_end:
            raise HTTPException(
                status_code=409,
                detail=f"{schedule['course_code']} has an incorrect duration"
            )

        students = get_course_students(db, course_id)

        expected_student_ids = {
            student["student_id"] for student in students
        }

        allocations = db.execute(
            text("""
                SELECT
                    er.room_allocation_id,
                    er.classroom_id,
                    er.allocated_students,
                    cl.capacity,
                    cl.room_purpose,
                    (
                        SELECT COUNT(*)
                        FROM exam_student_room_assignments a
                        WHERE a.room_allocation_id = er.room_allocation_id
                    ) AS actual_assigned
                FROM exam_schedule_rooms er
                JOIN classrooms cl
                    ON cl.classroom_id = er.classroom_id
                WHERE er.exam_schedule_id = :schedule_id
            """),
            {"schedule_id": schedule_id}
        ).mappings().all()

        if not allocations:
            raise HTTPException(
                status_code=409,
                detail=f"{schedule['course_code']} has no room allocations"
            )

        allocated_room_ids = set()

        for allocation in allocations:
            if allocation["room_purpose"] not in ("Examination", "Both"):
                raise HTTPException(
                    status_code=409,
                    detail=f"{schedule['course_code']} uses an ineligible room"
                )

            if allocation["allocated_students"] <= 0:
                raise HTTPException(
                    status_code=409,
                    detail="An empty room allocation was found"
                )

            if allocation["allocated_students"] > allocation["capacity"]:
                raise HTTPException(
                    status_code=409,
                    detail=f"{schedule['course_code']} exceeds room capacity"
                )

            if allocation["allocated_students"] != allocation["actual_assigned"]:
                raise HTTPException(
                    status_code=409,
                    detail=f"{schedule['course_code']} has inconsistent room assignments"
                )

            allocated_room_ids.add(allocation["classroom_id"])

        if schedule["classroom_id"] not in allocated_room_ids:
            raise HTTPException(
                status_code=409,
                detail=f"{schedule['course_code']} has an invalid primary room"
            )

        assigned_students = db.execute(
            text("""
                SELECT student_id
                FROM exam_student_room_assignments
                WHERE exam_schedule_id = :schedule_id
            """),
            {"schedule_id": schedule_id}
        ).scalars().all()

        if len(assigned_students) != len(set(assigned_students)):
            raise HTTPException(
                status_code=409,
                detail=f"{schedule['course_code']} has duplicate student assignments"
            )

        if expected_student_ids != set(assigned_students):
            raise HTTPException(
                status_code=409,
                detail=f"{schedule['course_code']} has incomplete student assignments"
            )

    # Check room conflicts across examinations.
    room_conflict = db.execute(
        text("""
            SELECT a.exam_schedule_id, b.exam_schedule_id
            FROM exam_schedules a
            JOIN exam_schedules b
              ON a.exam_schedule_id < b.exam_schedule_id
             AND a.exam_date = b.exam_date
             AND a.start_time < b.end_time
             AND a.end_time > b.start_time
            WHERE
                (
                    a.classroom_id = b.classroom_id
                    OR EXISTS (
                        SELECT 1
                        FROM exam_schedule_rooms ar
                        WHERE ar.exam_schedule_id = a.exam_schedule_id
                          AND (
                              ar.classroom_id = b.classroom_id
                              OR EXISTS (
                                  SELECT 1
                                  FROM exam_schedule_rooms br
                                  WHERE br.exam_schedule_id = b.exam_schedule_id
                                    AND br.classroom_id = ar.classroom_id
                              )
                          )
                    )
                    OR EXISTS (
                        SELECT 1
                        FROM exam_schedule_rooms br
                        WHERE br.exam_schedule_id = b.exam_schedule_id
                          AND br.classroom_id = a.classroom_id
                    )
                )
            LIMIT 1
        """)
    ).first()

    if room_conflict:
        raise HTTPException(
            status_code=409,
            detail="Room conflict detected between examination schedules"
        )

    # Check shared-student conflicts across examinations.
    student_conflict = db.execute(
        text("""
            SELECT a.exam_schedule_id, b.exam_schedule_id
            FROM exam_schedules a
            JOIN exam_schedules b
              ON a.exam_schedule_id < b.exam_schedule_id
             AND a.exam_date = b.exam_date
             AND a.start_time < b.end_time
             AND a.end_time > b.start_time
            JOIN course_enrollments ea
              ON ea.course_id = a.course_id
             AND ea.status = 'Enrolled'
            JOIN course_enrollments eb
              ON eb.course_id = b.course_id
             AND eb.student_id = ea.student_id
             AND eb.status = 'Enrolled'
            LIMIT 1
        """)
    ).first()

    if student_conflict:
        raise HTTPException(
            status_code=409,
            detail="A student has overlapping examination schedules"
        )

    return {
        "total_courses": len(expected_courses),
        "total_schedules": len(schedules)
    }


# =========================================================
# EXAMINATION NOTIFICATIONS
# =========================================================

def create_examination_notifications(
    db: Session,
    examination_id: int
):
    """
    Create personalized in-app notifications for students
    who have an assigned room in this published examination.

    Uses the existing notifications table and existing
    student accounts. No separate notification system.
    """

    examination = get_examination(db, examination_id)

    title = f"Examination Published: {examination['examination_name']}"

    rows = db.execute(
        text("""
            SELECT
                u.user_id,
                s.student_id,
                s.registration_number,
                c.course_code,
                c.course_name,
                es.exam_date,
                es.start_time::TEXT AS start_time,
                es.end_time::TEXT AS end_time,
                cl.room_number,
                b.building_name

            FROM exam_student_room_assignments a

            JOIN exam_schedules es
                ON es.exam_schedule_id = a.exam_schedule_id

            JOIN course_enrollments ce
                ON ce.course_id = es.course_id
               AND ce.student_id = a.student_id
               AND ce.status = 'Enrolled'

            JOIN students s
                ON s.student_id = a.student_id

            JOIN users u
                ON u.student_id = s.student_id
               AND u.role = 'Student'
               AND u.is_active = TRUE

            JOIN courses c
                ON c.course_id = es.course_id

            JOIN exam_schedule_rooms er
                ON er.room_allocation_id = a.room_allocation_id

            JOIN classrooms cl
                ON cl.classroom_id = er.classroom_id

            JOIN buildings b
                ON b.building_id = cl.building_id

            WHERE es.examination_id = :examination_id

            ORDER BY
                u.user_id,
                es.exam_date,
                es.start_time,
                c.course_code
        """),
        {"examination_id": examination_id}
    ).mappings().all()

    student_notifications = {}

    for row in rows:
        user_id = row["user_id"]

        if user_id not in student_notifications:
            student_notifications[user_id] = []

        exam_date = row["exam_date"].strftime("%d %b %Y")

        detail = (
            f"{row['course_code']} - {row['course_name']}\n"
            f"Date: {exam_date}\n"
            f"Time: {row['start_time']} - {row['end_time']}\n"
            f"Room: {row['room_number']}, {row['building_name']}"
        )

        student_notifications[user_id].append(detail)

    inserted_count = 0

    for user_id, exam_details in student_notifications.items():
        message = (
            f"Your examination timetable has been published.\n\n"
            f"Examination: {examination['examination_name']}\n\n"
            f"Your examination schedule:\n\n"
            + "\n\n".join(exam_details)
            + "\n\nPlease check the Student Examination section "
              "for any future updates."
        )

        # Prevent duplicate notifications when an unchanged
        # examination is unpublished and published again.
        already_exists = db.execute(
            text("""
                SELECT notification_id
                FROM notifications
                WHERE user_id = :user_id
                  AND title = :title
                  AND message = :message
                  AND notification_type = 'Examination'
                LIMIT 1
            """),
            {
                "user_id": user_id,
                "title": title,
                "message": message
            }
        ).first()

        if already_exists:
            continue

        db.execute(
            text("""
                INSERT INTO notifications (
                    user_id,
                    title,
                    message,
                    notification_type
                )
                VALUES (
                    :user_id,
                    :title,
                    :message,
                    'Examination'
                )
            """),
            {
                "user_id": user_id,
                "title": title,
                "message": message
            }
        )

        inserted_count += 1

    return {
        "recipients_count": len(student_notifications),
        "notifications_created": inserted_count
    }


# =========================================================
# OPTIONS
# =========================================================

@router.get("/options")
def get_examination_options(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    programs = db.execute(
        text("""
            SELECT
                program_id,
                program_name,
                program_code,
                department_id
            FROM programs
            ORDER BY program_name
        """)
    ).mappings().all()

    courses = db.execute(
        text("""
            SELECT
                c.course_id,
                c.course_code,
                c.course_name,
                c.credits,
                c.semester,
                c.program_id,
                p.program_name,
                p.program_code
            FROM courses c
            JOIN programs p
                ON p.program_id = c.program_id
            ORDER BY p.program_name, c.semester, c.course_code
        """)
    ).mappings().all()

    classrooms = db.execute(
        text("""
            SELECT
                cl.classroom_id,
                cl.room_number,
                cl.room_type,
                cl.capacity,
                cl.floor_number,
                cl.building_id,
                cl.room_purpose,
                b.building_name,
                b.building_code
            FROM classrooms cl
            JOIN buildings b
                ON b.building_id = cl.building_id
            WHERE cl.room_purpose IN ('Examination', 'Both')
              AND cl.capacity > 0
            ORDER BY b.building_name, cl.room_number
        """)
    ).mappings().all()

    return {
        "programs": [dict(row) for row in programs],
        "courses": [dict(row) for row in courses],
        "classrooms": [dict(row) for row in classrooms],
        "examination_types": [
            "CA1", "CA2", "CA3", "Midterm", "Endterm"
        ],
        "examination_durations": {
            "CA1": 60,
            "CA2": 60,
            "CA3": 60,
            "Midterm": 90,
            "Endterm": 180
        }
    }


# =========================================================
# EXAMINATION COURSE RETRIEVAL
# =========================================================

@router.get("/{examination_id}/courses")
def get_examination_courses(
    examination_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    examination = get_examination(db, examination_id)

    courses = get_program_courses(
        db,
        examination["program_id"],
        examination["semester"]
    )

    scheduled_ids = set(
        db.execute(
            text("""
                SELECT course_id
                FROM exam_schedules
                WHERE examination_id = :examination_id
            """),
            {"examination_id": examination_id}
        ).scalars().all()
    )

    result = []

    for course in courses:
        item = dict(course)
        item["is_scheduled"] = item["course_id"] in scheduled_ids
        item["enrolled_students"] = get_student_count(
            db,
            item["course_id"]
        )
        result.append(item)

    return {
        "examination_id": examination_id,
        "program_id": examination["program_id"],
        "semester": examination["semester"],
        "examination_type": examination["examination_type"],
        "duration_minutes": get_exam_duration(
            examination["examination_type"]
        ),
        "schedule_status": examination["schedule_status"],
        "total_courses": len(result),
        "courses": result
    }


# =========================================================
# EXAMINATION CRUD
# =========================================================

@router.get("/")
def get_examinations(
    academic_year: str | None = Query(default=None),
    program_id: int | None = Query(default=None, gt=0),
    semester: int | None = Query(default=None, gt=0),
    examination_type: ExaminationType | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    query = """
        SELECT
            e.examination_id,
            e.examination_name,
            e.examination_type,
            e.academic_year,
            e.program_id,
            p.program_name,
            p.program_code,
            e.semester,
            e.start_date,
            e.end_date,
            e.schedule_status,
            e.published_at,
            COUNT(es.exam_schedule_id) AS total_schedules
        FROM examinations e
        JOIN programs p
            ON p.program_id = e.program_id
        LEFT JOIN exam_schedules es
            ON es.examination_id = e.examination_id
        WHERE 1 = 1
    """

    params = {}

    if academic_year:
        query += " AND e.academic_year = :academic_year"
        params["academic_year"] = academic_year

    if program_id:
        query += " AND e.program_id = :program_id"
        params["program_id"] = program_id

    if semester:
        query += " AND e.semester = :semester"
        params["semester"] = semester

    if examination_type:
        query += " AND e.examination_type = :examination_type"
        params["examination_type"] = examination_type

    query += """
        GROUP BY e.examination_id, p.program_name, p.program_code
        ORDER BY e.start_date DESC, e.examination_id DESC
    """

    rows = db.execute(
        text(query),
        params
    ).mappings().all()

    examinations = []

    for row in rows:
        item = dict(row)
        item["duration_minutes"] = get_exam_duration(
            item["examination_type"]
        )
        examinations.append(item)

    return {
        "total_examinations": len(examinations),
        "examinations": examinations
    }


@router.get("/{examination_id}")
def get_examination_details(
    examination_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    examination = get_examination(db, examination_id)
    schedules = schedule_response(db, examination_id)

    details = dict(examination)
    details["duration_minutes"] = get_exam_duration(
        details["examination_type"]
    )

    return {
        "examination": details,
        "total_schedules": len(schedules),
        "schedules": schedules
    }


@router.post("/")
def create_examination(
    payload: ExaminationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    validate_examination_dates(
        payload.start_date,
        payload.end_date
    )

    program = validate_program(db, payload.program_id)

    courses = get_program_courses(
        db,
        payload.program_id,
        payload.semester
    )

    if not courses:
        raise HTTPException(
            status_code=400,
            detail="No courses found for the selected program and semester"
        )

    duration = get_exam_duration(payload.examination_type)

    examination_name = generate_examination_name(
        db,
        payload.examination_type,
        payload.program_id,
        payload.semester,
        payload.academic_year
    )

    try:
        examination_id = db.execute(
            text("""
                INSERT INTO examinations (
                    examination_name,
                    examination_type,
                    academic_year,
                    program_id,
                    semester,
                    start_date,
                    end_date
                )
                VALUES (
                    :examination_name,
                    :examination_type,
                    :academic_year,
                    :program_id,
                    :semester,
                    :start_date,
                    :end_date
                )
                RETURNING examination_id
            """),
            {
                "examination_name": examination_name,
                **payload.model_dump()
            }
        ).scalar_one()

        db.commit()

        return {
            "message": "Examination created successfully",
            "examination_id": examination_id,
            "examination_name": examination_name,
            "examination_type": payload.examination_type,
            "duration_minutes": duration,
            "schedule_status": "Draft",
            "program_id": payload.program_id,
            "program_name": program["program_name"],
            "semester": payload.semester,
            "total_courses": len(courses)
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create examination. Check the examination type and database constraints."
        )


@router.put("/{examination_id}")
def update_examination(
    examination_id: int,
    payload: ExaminationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    existing = ensure_draft(db, examination_id)

    validate_examination_dates(
        payload.start_date,
        payload.end_date
    )

    validate_program(db, payload.program_id)

    courses = get_program_courses(
        db,
        payload.program_id,
        payload.semester
    )

    if not courses:
        raise HTTPException(
            status_code=400,
            detail="No courses found for the selected program and semester"
        )

    schedule_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM exam_schedules
            WHERE examination_id = :examination_id
        """),
        {"examination_id": examination_id}
    ).scalar_one()

    if schedule_count:
        if (
            existing["examination_type"] != payload.examination_type
            or existing["program_id"] != payload.program_id
            or existing["semester"] != payload.semester
            or existing["start_date"] != payload.start_date
            or existing["end_date"] != payload.end_date
        ):
            raise HTTPException(
                status_code=409,
                detail=(
                    "Remove existing schedules before changing the "
                    "examination type, program, semester or date range."
                )
            )

    examination_name = generate_examination_name(
        db,
        payload.examination_type,
        payload.program_id,
        payload.semester,
        payload.academic_year
    )

    db.execute(
        text("""
            UPDATE examinations
            SET
                examination_name = :examination_name,
                examination_type = :examination_type,
                academic_year = :academic_year,
                program_id = :program_id,
                semester = :semester,
                start_date = :start_date,
                end_date = :end_date
            WHERE examination_id = :examination_id
        """),
        {
            "examination_name": examination_name,
            **payload.model_dump(),
            "examination_id": examination_id
        }
    )

    db.commit()

    return {
        "message": "Examination updated successfully",
        "examination_id": examination_id,
        "examination_name": examination_name,
        "duration_minutes": get_exam_duration(
            payload.examination_type
        )
    }


@router.delete("/{examination_id}")
def delete_examination(
    examination_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    examination = get_examination(db, examination_id)

    if examination["schedule_status"] == "Published":
        raise HTTPException(
            status_code=409,
            detail="Unpublish the examination before deleting it"
        )

    schedule_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM exam_schedules
            WHERE examination_id = :examination_id
        """),
        {"examination_id": examination_id}
    ).scalar_one()

    if schedule_count:
        raise HTTPException(
            status_code=409,
            detail=f"Remove its {schedule_count} schedule(s) before deleting"
        )

    db.execute(
        text("""
            DELETE FROM examinations
            WHERE examination_id = :examination_id
        """),
        {"examination_id": examination_id}
    )

    db.commit()

    return {"message": "Examination deleted successfully"}


# =========================================================
# PUBLISH / UNPUBLISH
# =========================================================

@router.post("/{examination_id}/publish")
def publish_examination(
    examination_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    examination = get_examination(db, examination_id)

    if examination["schedule_status"] == "Published":
        raise HTTPException(
            status_code=409,
            detail="This examination is already published"
        )

    validation = validate_before_publish(
        db,
        examination_id
    )

    try:
        # Change status and create notifications in the same
        # transaction. If notification creation fails, the
        # publication is rolled back as well.
        db.execute(
            text("""
                UPDATE examinations
                SET
                    schedule_status = 'Published',
                    published_at = CURRENT_TIMESTAMP
                WHERE examination_id = :examination_id
            """),
            {"examination_id": examination_id}
        )

        notification_result = create_examination_notifications(
            db,
            examination_id
        )

        db.commit()

        return {
            "message": "Examination published successfully",
            "examination_id": examination_id,
            "schedule_status": "Published",
            "total_courses": validation["total_courses"],
            "total_schedules": validation["total_schedules"],
            "notification_recipients": notification_result["recipients_count"],
            "notifications_created": notification_result["notifications_created"]
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise


@router.post("/{examination_id}/unpublish")
def unpublish_examination(
    examination_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    examination = get_examination(db, examination_id)

    if examination["schedule_status"] != "Published":
        raise HTTPException(
            status_code=409,
            detail="This examination is not currently published"
        )

    db.execute(
        text("""
            UPDATE examinations
            SET
                schedule_status = 'Draft',
                published_at = NULL
            WHERE examination_id = :examination_id
        """),
        {"examination_id": examination_id}
    )

    db.commit()

    return {
        "message": "Examination unpublished successfully",
        "examination_id": examination_id,
        "schedule_status": "Draft"
    }


# =========================================================
# SCHEDULE RETRIEVAL
# =========================================================

@router.get("/{examination_id}/schedules")
def get_examination_schedules(
    examination_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_examination(db, examination_id)

    schedules = schedule_response(db, examination_id)

    return {
        "examination_id": examination_id,
        "total_schedules": len(schedules),
        "schedules": schedules
    }


# =========================================================
# CREATE ONE SCHEDULE
# =========================================================

@router.post("/{examination_id}/schedules")
def create_exam_schedule(
    examination_id: int,
    payload: ScheduleCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    course, classroom, students, actual_end_time = validate_schedule(
        db,
        examination_id,
        payload
    )

    try:
        schedule_id = db.execute(
            text("""
                INSERT INTO exam_schedules (
                    examination_id,
                    course_id,
                    classroom_id,
                    exam_date,
                    start_time,
                    end_time
                )
                VALUES (
                    :examination_id,
                    :course_id,
                    :classroom_id,
                    :exam_date,
                    :start_time,
                    :end_time
                )
                RETURNING exam_schedule_id
            """),
            {
                "examination_id": examination_id,
                "course_id": payload.course_id,
                "classroom_id": payload.classroom_id,
                "exam_date": payload.exam_date,
                "start_time": payload.start_time,
                "end_time": actual_end_time
            }
        ).scalar_one()

        create_room_allocation(
            db,
            schedule_id,
            classroom["classroom_id"],
            students
        )

        db.commit()

        examination = get_examination(db, examination_id)

        return {
            "message": "Examination schedule created successfully",
            "exam_schedule_id": schedule_id,
            "allocated_students": len(students),
            "room_number": classroom["room_number"],
            "start_time": payload.start_time.isoformat(),
            "end_time": actual_end_time.isoformat(),
            "duration_minutes": get_exam_duration(
                examination["examination_type"]
            )
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Schedule conflicts with an existing database constraint"
        )


# =========================================================
# BULK SCHEDULING
# =========================================================

@router.post("/{examination_id}/schedules/bulk")
def create_bulk_exam_schedules(
    examination_id: int,
    payload: BulkScheduleCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    examination = ensure_draft(db, examination_id)

    expected_courses = get_program_courses(
        db,
        examination["program_id"],
        examination["semester"]
    )

    expected_ids = {
        course["course_id"] for course in expected_courses
    }

    submitted_ids = [
        item.course_id for item in payload.schedules
    ]

    if len(submitted_ids) != len(set(submitted_ids)):
        raise HTTPException(
            status_code=400,
            detail="A course cannot appear more than once in bulk scheduling"
        )

    missing = expected_ids - set(submitted_ids)
    unexpected = set(submitted_ids) - expected_ids

    if unexpected:
        raise HTTPException(
            status_code=400,
            detail="Submitted courses do not belong to this program and semester"
        )

    if missing:
        raise HTTPException(
            status_code=400,
            detail=f"Missing course IDs: {sorted(missing)}"
        )

    created_ids = []

    try:
        for item in payload.schedules:
            course, classroom, students, actual_end_time = validate_schedule(
                db,
                examination_id,
                item
            )

            schedule_id = db.execute(
                text("""
                    INSERT INTO exam_schedules (
                        examination_id,
                        course_id,
                        classroom_id,
                        exam_date,
                        start_time,
                        end_time
                    )
                    VALUES (
                        :examination_id,
                        :course_id,
                        :classroom_id,
                        :exam_date,
                        :start_time,
                        :end_time
                    )
                    RETURNING exam_schedule_id
                """),
                {
                    "examination_id": examination_id,
                    "course_id": item.course_id,
                    "classroom_id": item.classroom_id,
                    "exam_date": item.exam_date,
                    "start_time": item.start_time,
                    "end_time": actual_end_time
                }
            ).scalar_one()

            create_room_allocation(
                db,
                schedule_id,
                classroom["classroom_id"],
                students
            )

            created_ids.append(schedule_id)

        db.commit()

        return {
            "message": "All examination schedules created successfully",
            "examination_id": examination_id,
            "total_schedules_created": len(created_ids),
            "exam_schedule_ids": created_ids
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Bulk scheduling failed. No schedules were saved."
        )


# =========================================================
# UPDATE SCHEDULE
# =========================================================

@router.put("/schedules/{schedule_id}")
def update_exam_schedule(
    schedule_id: int,
    payload: ScheduleUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    existing = get_schedule(db, schedule_id)
    examination_id = existing["examination_id"]

    course, classroom, students, actual_end_time = validate_schedule(
        db,
        examination_id,
        payload,
        exclude_schedule_id=schedule_id
    )

    try:
        db.execute(
            text("""
                UPDATE exam_schedules
                SET
                    course_id = :course_id,
                    classroom_id = :classroom_id,
                    exam_date = :exam_date,
                    start_time = :start_time,
                    end_time = :end_time
                WHERE exam_schedule_id = :schedule_id
            """),
            {
                "course_id": payload.course_id,
                "classroom_id": payload.classroom_id,
                "exam_date": payload.exam_date,
                "start_time": payload.start_time,
                "end_time": actual_end_time,
                "schedule_id": schedule_id
            }
        )

        db.execute(
            text("""
                DELETE FROM exam_schedule_rooms
                WHERE exam_schedule_id = :schedule_id
            """),
            {"schedule_id": schedule_id}
        )

        create_room_allocation(
            db,
            schedule_id,
            classroom["classroom_id"],
            students
        )

        db.commit()

        return {
            "message": "Examination schedule updated successfully",
            "exam_schedule_id": schedule_id,
            "start_time": payload.start_time.isoformat(),
            "end_time": actual_end_time.isoformat()
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to update the examination schedule"
        )


# =========================================================
# DELETE SCHEDULE
# =========================================================

@router.delete("/schedules/{schedule_id}")
def delete_exam_schedule(
    schedule_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    schedule = get_schedule(db, schedule_id)

    ensure_draft(
        db,
        schedule["examination_id"]
    )

    db.execute(
        text("""
            DELETE FROM exam_schedules
            WHERE exam_schedule_id = :schedule_id
        """),
        {"schedule_id": schedule_id}
    )

    db.commit()

    return {"message": "Examination schedule deleted successfully"}


# =========================================================
# AUTOMATIC EXAMINATION SCHEDULING
# GRAPH COLORING + BACKTRACKING + ROOM ALLOCATION
# =========================================================

@router.post("/{examination_id}/schedules/auto-generate")
def auto_generate_exam_schedules(
    examination_id: int,
    payload: AutoScheduleRequest,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    examination = ensure_draft(db, examination_id)

    examination_type = examination["examination_type"]
    duration = get_exam_duration(examination_type)

    # -----------------------------------------------------
    # 1. Prepare and validate examination sessions
    # -----------------------------------------------------

    configured_sessions = []

    for session in payload.sessions:
        actual_end_time = calculate_end_time(
            examination_type,
            session.start_time
        )

        configured_sessions.append({
            "label": session.label,
            "start_time": session.start_time,
            "end_time": actual_end_time
        })

    for index, session in enumerate(configured_sessions):
        for other in configured_sessions[index + 1:]:
            if (
                session["start_time"] < other["end_time"]
                and session["end_time"] > other["start_time"]
            ):
                raise HTTPException(
                    status_code=400,
                    detail="Configured examination sessions overlap"
                )

    # -----------------------------------------------------
    # 2. Check existing schedules
    # -----------------------------------------------------

    existing_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM exam_schedules
            WHERE examination_id = :examination_id
        """),
        {"examination_id": examination_id}
    ).scalar_one()

    if existing_count:
        raise HTTPException(
            status_code=409,
            detail=(
                "Remove existing schedules before generating "
                "a new timetable"
            )
        )

    # -----------------------------------------------------
    # 3. Retrieve courses and enrolled students
    # -----------------------------------------------------

    courses = get_program_courses(
        db,
        examination["program_id"],
        examination["semester"]
    )

    if not courses:
        raise HTTPException(
            status_code=400,
            detail="No courses found for this program and semester"
        )

    course_data = []
    course_student_sets = {}

    for course in courses:
        students = get_course_students(
            db,
            course["course_id"]
        )

        if not students:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"No active enrolled students found for "
                    f"{course['course_code']}"
                )
            )

        student_ids = {
            student["student_id"]
            for student in students
        }

        course_student_sets[course["course_id"]] = student_ids

        course_data.append({
            "course": course,
            "students": students,
            "student_count": len(students),
            "course_id": course["course_id"]
        })

    # -----------------------------------------------------
    # 4. Construct the conflict graph
    #
    # Each course is a vertex.
    # An edge exists between two courses if they share
    # at least one enrolled student.
    #
    # Connected courses cannot receive the same color
    # (examination time slot).
    # -----------------------------------------------------

    graph = {
        item["course_id"]: set()
        for item in course_data
    }

    for index, first in enumerate(course_data):
        first_id = first["course_id"]
        first_students = course_student_sets[first_id]

        for second in course_data[index + 1:]:
            second_id = second["course_id"]
            second_students = course_student_sets[second_id]

            if first_students.intersection(second_students):
                graph[first_id].add(second_id)
                graph[second_id].add(first_id)

    # -----------------------------------------------------
    # 5. Generate all possible date/session slots
    # -----------------------------------------------------

    exam_dates = generate_exam_dates(
        examination["start_date"],
        examination["end_date"],
        payload.include_weekends
    )

    if not exam_dates:
        raise HTTPException(
            status_code=400,
            detail=(
                "No valid examination dates in the selected "
                "date range"
            )
        )

    slots = []
    slot_id = 0

    for exam_date in exam_dates:
        for session in configured_sessions:
            slots.append({
                "slot_id": slot_id,
                "exam_date": exam_date,
                "label": session["label"],
                "start_time": session["start_time"],
                "end_time": session["end_time"]
            })

            slot_id += 1

    # -----------------------------------------------------
    # 6. Retrieve eligible examination rooms
    # -----------------------------------------------------

    rooms = get_exam_rooms(db)

    if not rooms:
        raise HTTPException(
            status_code=400,
            detail="No examination rooms available"
        )

    # -----------------------------------------------------
    # 7. Calculate available rooms and capacity per slot
    #
    # Existing examinations are considered here.
    # -----------------------------------------------------

    available_rooms_by_slot = {}
    slot_capacities = {}

    for slot in slots:
        current_rooms = []

        for room in rooms:
            available = is_exam_room_available(
                db,
                room["classroom_id"],
                slot["exam_date"],
                slot["start_time"],
                slot["end_time"]
            )

            if available:
                current_rooms.append(dict(room))

        available_rooms_by_slot[slot["slot_id"]] = current_rooms

        slot_capacities[slot["slot_id"]] = sum(
            room["capacity"]
            for room in current_rooms
        )

    # -----------------------------------------------------
    # 8. Determine valid slots for each course
    #
    # A course cannot be assigned to a slot if:
    # - Its students have another examination then.
    # - Available room capacity is insufficient.
    # -----------------------------------------------------

    allowed_colors = {}
    weights = {}

    for item in course_data:
        course_id = item["course_id"]
        student_count = item["student_count"]

        weights[course_id] = student_count

        valid_slots = []

        for slot in slots:
            slot_id = slot["slot_id"]

            if slot_capacities[slot_id] < student_count:
                continue

            if has_student_exam_conflict(
                db,
                course_id,
                slot["exam_date"],
                slot["start_time"],
                slot["end_time"]
            ):
                continue

            valid_slots.append(slot_id)

        if not valid_slots:
            raise HTTPException(
                status_code=409,
                detail=(
                    f"No available examination slot for "
                    f"{item['course']['course_code']}"
                )
            )

        allowed_colors[course_id] = valid_slots
# -----------------------------------------------------
# 9. Apply graph coloring using backtracking
#
# Courses sharing students receive different colors.
# Each color represents a date/session slot.
#
# Room feasibility is checked during backtracking.
# -----------------------------------------------------
    color_assignment = color_graph_backtracking(
        graph=graph,
        vertices=list(graph.keys()),
        allowed_colors=allowed_colors,
        weights=weights,
        slot_rooms=available_rooms_by_slot
        )

    if color_assignment is None:
        raise HTTPException(
        status_code=409,
        detail=(
            "Unable to generate a conflict-free examination "
            "timetable with the available rooms and sessions. "
            "Try extending the examination date range, adding "
            "more examination sessions, or providing more rooms."
        )
    )


    # -----------------------------------------------------
    # 10. Group courses by assigned examination slot
    # -----------------------------------------------------

    courses_by_slot = {}

    for item in course_data:
        course_id = item["course_id"]
        assigned_slot = color_assignment[course_id]

        courses_by_slot.setdefault(
            assigned_slot,
            []
        ).append(item)

    # -----------------------------------------------------
    # 11. Allocate distinct rooms to courses in each slot
    #
    # Room allocation uses backtracking so that:
    # - Each course gets enough room capacity.
    # - A room is not assigned to two courses in the same slot.
    # -----------------------------------------------------

    room_assignments_by_course = {}

    for current_slot_id, slot_courses in courses_by_slot.items():

        slot_rooms = available_rooms_by_slot[current_slot_id]

        if not slot_rooms:
            raise HTTPException(
                status_code=409,
                detail=(
                    "No available rooms for one of the generated "
                    "examination sessions."
                )
            )

        room_result = allocate_rooms_backtracking(
            courses=slot_courses,
            rooms=slot_rooms
        )

        if room_result is None:
            raise HTTPException(
                status_code=409,
                detail=(
                    "Unable to allocate distinct rooms for all "
                    "courses in an examination session. Add more "
                    "rooms or extend the examination period."
                )
            )

        room_assignments_by_course.update(room_result)

    # -----------------------------------------------------
    # 12. Save generated schedules and student-room
    #     assignments in one database transaction
    # -----------------------------------------------------

    created_schedules = []

    try:
        for item in course_data:
            course = item["course"]
            students = item["students"]
            student_count = item["student_count"]
            course_id = item["course_id"]

            assigned_slot_id = color_assignment[course_id]

            slot = next(
                slot for slot in slots
                if slot["slot_id"] == assigned_slot_id
            )

            assigned_rooms = room_assignments_by_course.get(
                course_id
            )

            if not assigned_rooms:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        f"No room allocation found for "
                        f"{course['course_code']}"
                    )
                )

            # Verify the selected rooms provide enough capacity.
            total_capacity = sum(
                room["capacity"]
                for room in assigned_rooms
            )

            if total_capacity < student_count:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        f"Insufficient room capacity for "
                        f"{course['course_code']}"
                    )
                )

            # The first allocated room becomes the primary room.
            primary_room_id = assigned_rooms[0]["classroom_id"]

            schedule_id = db.execute(
                text("""
                    INSERT INTO exam_schedules (
                        examination_id,
                        course_id,
                        classroom_id,
                        exam_date,
                        start_time,
                        end_time
                    )
                    VALUES (
                        :examination_id,
                        :course_id,
                        :classroom_id,
                        :exam_date,
                        :start_time,
                        :end_time
                    )
                    RETURNING exam_schedule_id
                """),
                {
                    "examination_id": examination_id,
                    "course_id": course_id,
                    "classroom_id": primary_room_id,
                    "exam_date": slot["exam_date"],
                    "start_time": slot["start_time"],
                    "end_time": slot["end_time"]
                }
            ).scalar_one()

            # Allocate students across the selected rooms.
            student_index = 0
            room_details = []

            for room in assigned_rooms:
                remaining_students = (
                    student_count - student_index
                )

                if remaining_students <= 0:
                    break

                assigned_count = min(
                    room["capacity"],
                    remaining_students
                )

                assigned_students = students[
                    student_index:
                    student_index + assigned_count
                ]

                if not assigned_students:
                    continue

                allocation_id = create_room_allocation(
                    db,
                    schedule_id,
                    room["classroom_id"],
                    assigned_students
                )

                room_details.append({
                    "room_allocation_id": allocation_id,
                    "classroom_id": room["classroom_id"],
                    "room_number": room["room_number"],
                    "room_purpose": room["room_purpose"],
                    "capacity": room["capacity"],
                    "allocated_students": assigned_count,
                    "building_name": room["building_name"]
                })

                student_index += assigned_count

            if student_index != student_count:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        f"Not all students could be allocated "
                        f"for {course['course_code']}"
                    )
                )

            created_schedules.append({
                "exam_schedule_id": schedule_id,
                "course_id": course_id,
                "course_code": course["course_code"],
                "course_name": course["course_name"],
                "exam_date": slot["exam_date"].isoformat(),
                "session": slot["label"],
                "start_time": slot["start_time"].isoformat(),
                "end_time": slot["end_time"].isoformat(),
                "duration_minutes": duration,
                "total_students": student_count,
                "assigned_slot": assigned_slot_id,
                "rooms": room_details
            })

        # All schedules and student allocations are saved together.
        db.commit()

        return {
            "message": (
                "Automatic examination scheduling completed "
                "successfully using Graph Coloring and Backtracking"
            ),
            "examination_id": examination_id,
            "examination_type": examination_type,
            "duration_minutes": duration,
            "schedule_status": "Draft",
            "algorithm": "Graph Coloring with Backtracking",
            "total_courses_scheduled": len(created_schedules),
            "total_conflict_edges": sum(
                len(neighbors)
                for neighbors in graph.values()
            ) // 2,
            "total_slots_available": len(slots),
            "total_slots_used": len(courses_by_slot),
            "total_course_enrollments": sum(
                item["student_count"]
                for item in course_data
            ),
            "schedules": created_schedules
        }

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail=(
                "Automatic scheduling failed because of a database "
                "constraint. No schedules were saved."
            )
        )

    except Exception:
        db.rollback()
        raise
