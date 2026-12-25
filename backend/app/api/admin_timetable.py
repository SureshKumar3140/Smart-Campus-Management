
from datetime import time
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/admin/timetable",
    tags=["Admin Timetable Management"]
)


DayOfWeek = Literal[
    "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday"
]

WORKING_DAYS = [
    "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday"
]

PERIODS = [
    (time(9, 0), time(9, 55)),
    (time(9, 55), time(10, 50)),
    (time(10, 50), time(11, 45)),
    (time(12, 15), time(13, 10)),
    (time(13, 10), time(14, 5)),
    (time(14, 5), time(15, 0))
]


# =========================================================
# REQUEST SCHEMAS
# =========================================================

class TimetableCreate(BaseModel):
    batch_id: int = Field(gt=0)
    course_id: int = Field(gt=0)
    faculty_id: int | None = Field(default=None, gt=0)
    classroom_id: int = Field(gt=0)
    day_of_week: DayOfWeek
    start_time: time
    end_time: time
    academic_year: str = Field(min_length=4, max_length=20)


class TimetableUpdate(TimetableCreate):
    pass


# Retained temporarily so the current frontend payload is accepted.
# Bulk scheduling no longer relies on these manual assignments.
class BulkSubjectAssignment(BaseModel):
    course_id: int = Field(gt=0)
    faculty_id: int | None = Field(default=None, gt=0)
    classroom_id: int = Field(gt=0)


class BulkTimetablePreviewRequest(BaseModel):
    batch_id: int = Field(gt=0)
    academic_year: str = Field(min_length=4, max_length=20)
    assignments: list[BulkSubjectAssignment] = Field(default_factory=list)


class BulkTimetableGenerateRequest(BaseModel):
    batch_id: int = Field(gt=0)
    academic_year: str = Field(min_length=4, max_length=20)
    assignments: list[BulkSubjectAssignment] = Field(default_factory=list)
    entries: list[TimetableCreate] = Field(min_length=1)


# =========================================================
# BASIC DETAILS
# =========================================================

def get_batch_details(batch_id: int, db: Session):
    batch = db.execute(
        text("""
            SELECT
                sb.batch_id,
                sb.batch_name,
                sb.program_id,
                sb.semester,
                sb.academic_year,
                sb.section,
                sb.capacity,
                sb.status,
                sb.home_classroom_id,
                p.program_name,
                p.department_id
            FROM student_batches sb
            JOIN programs p
                ON p.program_id = sb.program_id
            WHERE sb.batch_id = :batch_id
        """),
        {"batch_id": batch_id}
    ).mappings().first()

    if not batch:
        raise HTTPException(404, "Batch not found")

    if batch["status"] != "Active":
        raise HTTPException(
            400,
            "Cannot schedule classes for an inactive batch"
        )

    return dict(batch)


def validate_batch_academic_year(batch: dict, academic_year: str):
    if batch["academic_year"] != academic_year:
        raise HTTPException(
            400,
            f"Academic year must match the selected batch "
            f"({batch['academic_year']})."
        )


def validate_time_range(start_time: time, end_time: time):
    if start_time >= end_time:
        raise HTTPException(
            400,
            "End time must be later than start time"
        )


def get_batch_student_count(batch_id: int, db: Session) -> int:
    return db.execute(
        text("""
            SELECT COUNT(*)
            FROM batch_students
            WHERE batch_id = :batch_id
        """),
        {"batch_id": batch_id}
    ).scalar_one()


# =========================================================
# COURSE AND FACULTY VALIDATION
# =========================================================

def get_course_details(course_id: int, batch: dict, db: Session):
    course = db.execute(
        text("""
            SELECT
                c.course_id,
                c.course_code,
                c.course_name,
                c.semester,
                c.program_id,
                c.faculty_id,
                c.course_type,
                c.weekly_periods,
                p.program_name,
                f.first_name || ' ' || f.last_name AS faculty_name
            FROM courses c
            JOIN programs p
                ON p.program_id = c.program_id
            LEFT JOIN faculty f
                ON f.faculty_id = c.faculty_id
            WHERE c.course_id = :course_id
        """),
        {"course_id": course_id}
    ).mappings().first()

    if not course:
        raise HTTPException(404, "Course not found")

    if (
        course["program_id"] != batch["program_id"]
        or course["semester"] != batch["semester"]
    ):
        raise HTTPException(
            400,
            "Selected course does not belong to this batch"
        )

    if not course["course_type"] or not course["weekly_periods"]:
        raise HTTPException(
            400,
            f"Workload is not configured for {course['course_code']}"
        )

    if course["weekly_periods"] <= 0:
        raise HTTPException(
            400,
            f"Invalid weekly workload for {course['course_code']}"
        )

    return dict(course)


def get_faculty_details(
    faculty_id: int | None,
    course: dict,
    batch: dict,
    db: Session
):
    selected_faculty_id = faculty_id or course["faculty_id"]

    if not selected_faculty_id:
        raise HTTPException(
            400,
            f"No faculty is assigned to {course['course_code']}. "
            "Assign a faculty member to the course first."
        )

    faculty = db.execute(
        text("""
            SELECT
                faculty_id,
                employee_id,
                first_name,
                last_name,
                designation,
                department_id
            FROM faculty
            WHERE faculty_id = :faculty_id
        """),
        {"faculty_id": selected_faculty_id}
    ).mappings().first()

    if not faculty:
        raise HTTPException(404, "Faculty member not found")

    if faculty["department_id"] != batch["department_id"]:
        raise HTTPException(
            400,
            "Faculty member must belong to the batch's department"
        )

    return dict(faculty)


# =========================================================
# CLASSROOM VALIDATION
# =========================================================

def verify_classroom(
    classroom_id: int,
    batch: dict,
    course: dict,
    db: Session
):
    classroom = db.execute(
        text("""
            SELECT
                cl.classroom_id,
                cl.room_number,
                cl.room_type,
                cl.capacity,
                cl.lab_specialization,
                b.building_name
            FROM classrooms cl
            JOIN buildings b
                ON b.building_id = cl.building_id
            WHERE cl.classroom_id = :classroom_id
        """),
        {"classroom_id": classroom_id}
    ).mappings().first()

    if not classroom:
        raise HTTPException(404, "Classroom not found")

    classroom = dict(classroom)

    allocation = db.execute(
        text("""
            SELECT allocation_type
            FROM classroom_departments
            WHERE classroom_id = :classroom_id
              AND department_id = :department_id
        """),
        {
            "classroom_id": classroom_id,
            "department_id": batch["department_id"]
        }
    ).first()

    if not allocation:
        raise HTTPException(
            400,
            "This classroom is not allocated to the batch's department"
        )

    allowed_room_types = {
        "Theory": ["Classroom"],
        "Practical": ["Laboratory"],
        "Seminar": ["Seminar Hall"],
        "Project": ["Classroom", "Laboratory"]
    }

    course_type = course["course_type"]

    if course_type not in allowed_room_types:
        raise HTTPException(
            400,
            f"Unsupported course type: {course_type}"
        )

    if classroom["room_type"] not in allowed_room_types[course_type]:
        raise HTTPException(
            400,
            f"{course_type} classes require "
            f"{', '.join(allowed_room_types[course_type])} facilities."
        )

    # Theory and project rooms must accommodate the batch capacity.
    # Practical labs are checked against the actual enrolled strength.
    enrolled_count = get_batch_student_count(batch["batch_id"], db)

    if course_type in ("Theory", "Project"):
        required_capacity = batch["capacity"]
    else:
        required_capacity = (
            enrolled_count if enrolled_count > 0 else batch["capacity"]
        )

    if classroom["capacity"] < required_capacity:
        raise HTTPException(
            400,
            f"Room {classroom['room_number']} has capacity "
            f"{classroom['capacity']}; required capacity is "
            f"{required_capacity}."
        )

    return classroom


def get_home_classroom(batch: dict, course: dict, db: Session):
    classroom_id = batch.get("home_classroom_id")

    if not classroom_id:
        raise HTTPException(
            400,
            f"No permanent classroom is assigned to "
            f"{batch['batch_name']}. Assign its home classroom first."
        )

    return verify_classroom(
        classroom_id,
        batch,
        course,
        db
    )


def get_department_lab_specialization(department_id: int) -> str:
    # Department IDs in this project:
    # 1 = CSE, 2 = ECE, 3 = ISE
    specializations = {
        1: "Computer",
        2: "Electronics",
        3: "Computer"
    }

    specialization = specializations.get(department_id)

    if not specialization:
        raise HTTPException(
            400,
            "No laboratory specialization is configured "
            "for this department."
        )

    return specialization



def get_available_room_candidates(
    batch: dict,
    course: dict,
    room_type: str,
    db: Session
):
    enrolled_count = get_batch_student_count(batch["batch_id"], db)
    enrolled_count = int(enrolled_count or 0)

    if room_type == "Laboratory":
        # Use actual enrollment for laboratory allocation.
        # For an empty batch, allow any suitable lab with capacity >= 1.
        required_capacity = max(enrolled_count, 1)
    else:
        # Theory and seminar room allocation retains batch-capacity checks.
        required_capacity = int(batch["capacity"])

    params = {
        "department_id": batch["department_id"],
        "room_type": room_type,
        "required_capacity": required_capacity
    }

    specialization_condition = ""

    if room_type == "Laboratory":
        specialization = get_department_lab_specialization(
            batch["department_id"]
        )

        params["specialization"] = specialization

        specialization_condition = """
            AND cl.lab_specialization ILIKE :specialization
        """

    rooms = db.execute(
        text("""
            SELECT
                cl.classroom_id,
                cl.room_number,
                cl.room_type,
                cl.capacity,
                cl.lab_specialization,
                b.building_name
            FROM classrooms cl
            JOIN buildings b
                ON b.building_id = cl.building_id
            JOIN classroom_departments cd
                ON cd.classroom_id = cl.classroom_id
            WHERE cd.department_id = :department_id
              AND cl.room_type = :room_type
              AND cl.capacity >= :required_capacity
        """ + specialization_condition + """
            ORDER BY
                cl.capacity,
                b.building_name,
                cl.room_number
        """),
        params
    ).mappings().all()

    return [dict(room) for room in rooms]



def select_automatic_classroom(
    batch: dict,
    course: dict,
    db: Session
):
    course_type = course["course_type"]

    # Theory classes always use the batch's permanent classroom.
    if course_type == "Theory":
        return get_home_classroom(batch, course, db)

    # Projects use the permanent classroom by default.
    # The course schema currently has no field indicating a lab requirement.
    if course_type == "Project":
        return get_home_classroom(batch, course, db)

    if course_type == "Practical":
        room_type = "Laboratory"
    elif course_type == "Seminar":
        room_type = "Seminar Hall"
    else:
        raise HTTPException(
            400,
            f"Unsupported course type: {course_type}"
        )

    candidates = get_available_room_candidates(
        batch,
        course,
        room_type,
        db
    )

    if not candidates:
        if room_type == "Laboratory":
            specialization = get_department_lab_specialization(
                batch["department_id"]
            )
            raise HTTPException(
                400,
                f"No suitable {specialization} laboratory with sufficient "
                f"capacity is allocated to {batch['program_name']}."
            )

        raise HTTPException(
            400,
            f"No suitable seminar hall is available for "
            f"{batch['batch_name']}."
        )

    # Prefer the least-used suitable room to distribute room usage.
    room_loads = db.execute(
        text("""
            SELECT
                classroom_id,
                COUNT(*) AS usage_count
            FROM timetables
            WHERE academic_year = :academic_year
            GROUP BY classroom_id
        """),
        {"academic_year": batch["academic_year"]}
    ).mappings().all()

    loads = {
        row["classroom_id"]: row["usage_count"]
        for row in room_loads
    }

    candidates.sort(
        key=lambda room: (
            loads.get(room["classroom_id"], 0),
            room["capacity"],
            room["room_number"]
        )
    )

    for candidate in candidates:
        try:
            return verify_classroom(
                candidate["classroom_id"],
                batch,
                course,
                db
            )
        except HTTPException:
            continue

    raise HTTPException(
        400,
        f"No valid room could be selected for {course['course_code']}."
    )


# =========================================================
# TIMETABLE CONFLICT VALIDATION
# =========================================================

def check_timetable_conflicts(
    batch_id: int,
    faculty_id: int,
    faculty_name: str,
    classroom_id: int,
    course: dict,
    day_of_week: str,
    start_time: time,
    end_time: time,
    academic_year: str,
    db: Session,
    exclude_timetable_id: int | None = None
):
    common_params = {
        "day_of_week": day_of_week,
        "start_time": start_time,
        "end_time": end_time,
        "academic_year": academic_year,
        "exclude_id": exclude_timetable_id
    }

    exclude_condition = """
        AND (
            CAST(:exclude_id AS INTEGER) IS NULL
            OR t.timetable_id <> CAST(:exclude_id AS INTEGER)
        )
    """

    faculty_conflict = db.execute(
        text("""
            SELECT
                c.course_code,
                t.start_time,
                t.end_time,
                sb.batch_name
            FROM timetables t
            JOIN courses c
                ON c.course_id = t.course_id
            JOIN student_batches sb
                ON sb.batch_id = t.batch_id
            WHERE t.faculty_id = :faculty_id
              AND t.day_of_week = :day_of_week
              AND t.academic_year = :academic_year
              AND t.start_time < :end_time
              AND t.end_time > :start_time
        """ + exclude_condition + """
            LIMIT 1
        """),
        {
            **common_params,
            "faculty_id": faculty_id
        }
    ).mappings().first()

    if faculty_conflict:
        raise HTTPException(
            409,
            f"Faculty conflict: {faculty_name} is already assigned to "
            f"{faculty_conflict['course_code']} for "
            f"{faculty_conflict['batch_name']} from "
            f"{faculty_conflict['start_time']} to "
            f"{faculty_conflict['end_time']}."
        )

    classroom_conflict = db.execute(
        text("""
            SELECT
                c.course_code,
                t.start_time,
                t.end_time
            FROM timetables t
            JOIN courses c
                ON c.course_id = t.course_id
            WHERE t.classroom_id = :classroom_id
              AND t.day_of_week = :day_of_week
              AND t.academic_year = :academic_year
              AND t.start_time < :end_time
              AND t.end_time > :start_time
        """ + exclude_condition + """
            LIMIT 1
        """),
        {
            **common_params,
            "classroom_id": classroom_id
        }
    ).mappings().first()

    if classroom_conflict:
        raise HTTPException(
            409,
            f"Classroom conflict: room is already booked for "
            f"{classroom_conflict['course_code']} from "
            f"{classroom_conflict['start_time']} to "
            f"{classroom_conflict['end_time']}."
        )

    batch_conflict = db.execute(
        text("""
            SELECT
                c.course_code,
                t.start_time,
                t.end_time
            FROM timetables t
            JOIN courses c
                ON c.course_id = t.course_id
            WHERE t.batch_id = :batch_id
              AND t.day_of_week = :day_of_week
              AND t.academic_year = :academic_year
              AND t.start_time < :end_time
              AND t.end_time > :start_time
        """ + exclude_condition + """
            LIMIT 1
        """),
        {
            **common_params,
            "batch_id": batch_id
        }
    ).mappings().first()

    if batch_conflict:
        raise HTTPException(
            409,
            f"Batch conflict: {batch_conflict['course_code']} is already "
            f"scheduled from {batch_conflict['start_time']} to "
            f"{batch_conflict['end_time']}."
        )


# =========================================================
# TIMETABLE ENTRY DETAILS
# =========================================================

def get_timetable_entry(timetable_id: int, db: Session):
    result = db.execute(
        text("""
            SELECT
                t.timetable_id,
                t.batch_id,
                sb.batch_name,
                sb.section,
                t.course_id,
                c.course_code,
                c.course_name,
                c.course_type,
                c.weekly_periods,
                c.program_id,
                p.program_name,
                t.faculty_id,
                f.employee_id,
                f.first_name || ' ' || f.last_name AS faculty_name,
                t.classroom_id,
                cl.room_number,
                cl.room_type,
                b.building_name,
                t.day_of_week,
                t.start_time,
                t.end_time,
                t.academic_year,
                t.semester
            FROM timetables t
            JOIN student_batches sb
                ON sb.batch_id = t.batch_id
            JOIN courses c
                ON c.course_id = t.course_id
            JOIN programs p
                ON p.program_id = c.program_id
            JOIN faculty f
                ON f.faculty_id = t.faculty_id
            JOIN classrooms cl
                ON cl.classroom_id = t.classroom_id
            JOIN buildings b
                ON b.building_id = cl.building_id
            WHERE t.timetable_id = :timetable_id
        """),
        {"timetable_id": timetable_id}
    ).mappings().first()

    if not result:
        raise HTTPException(404, "Timetable entry not found")

    return dict(result)


# =========================================================
# AUTOMATIC BULK ASSIGNMENTS
# =========================================================

def prepare_automatic_bulk_assignments(
    batch: dict,
    db: Session
):
    courses = db.execute(
        text("""
            SELECT course_id
            FROM courses
            WHERE program_id = :program_id
              AND semester = :semester
            ORDER BY course_code
        """),
        {
            "program_id": batch["program_id"],
            "semester": batch["semester"]
        }
    ).scalars().all()

    if not courses:
        raise HTTPException(
            400,
            "No subjects are configured for this program and semester."
        )

    assignments = []

    for course_id in courses:
        course = get_course_details(course_id, batch, db)

        faculty = get_faculty_details(
            None,
            course,
            batch,
            db
        )

        classroom = select_automatic_classroom(
            batch,
            course,
            db
        )

        assignments.append({
            "course": course,
            "faculty_id": faculty["faculty_id"],
            "faculty_name": (
                f"{faculty['first_name']} "
                f"{faculty['last_name'] or ''}"
            ).strip(),
            "classroom_id": classroom["classroom_id"],
            "classroom_name": (
                f"{classroom['building_name']} "
                f"{classroom['room_number']}"
            ),
            "room_type": classroom["room_type"]
        })

    return assignments


# =========================================================
# WEEKLY SCHEDULER
# =========================================================

def generate_weekly_schedule(
    assignments: list[dict],
    batch_id: int,
    academic_year: str,
    db: Session
):
    slots = []

    for day in WORKING_DAYS:
        for period_number, (start_time, end_time) in enumerate(PERIODS):
            slots.append({
                "day_of_week": day,
                "period_number": period_number + 1,
                "start_time": start_time,
                "end_time": end_time
            })

    existing_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM timetables
            WHERE batch_id = :batch_id
              AND academic_year = :academic_year
        """),
        {
            "batch_id": batch_id,
            "academic_year": academic_year
        }
    ).scalar_one()

    if existing_count:
        raise HTTPException(
            409,
            "This batch already has timetable entries. "
            "Existing entries will not be overwritten."
        )

    blocks = []

    for assignment in assignments:
        course = assignment["course"]
        weekly_periods = course["weekly_periods"]

        if course["course_type"] == "Practical":
            if weekly_periods % 2 != 0:
                raise HTTPException(
                    400,
                    f"Practical workload for {course['course_code']} "
                    "must be even."
                )
            block_size = 2
        else:
            block_size = 1

        for _ in range(weekly_periods // block_size):
            blocks.append({
                **assignment,
                "block_size": block_size
            })

    total_periods = sum(block["block_size"] for block in blocks)

    if total_periods > len(slots):
        raise HTTPException(
            400,
            "The selected subjects exceed the 30 available weekly periods."
        )

    blocks.sort(
        key=lambda item: (
            item["block_size"],
            item["course"]["weekly_periods"]
        ),
        reverse=True
    )

    occupied = set()
    faculty_occupied = set()
    classroom_occupied = set()
    course_day_occupied = set()
    selected_schedule = []

    candidates = []

    for block in blocks:
        block_candidates = []

        for index in range(len(slots)):
            selected = slots[index:index + block["block_size"]]

            if len(selected) != block["block_size"]:
                continue

            valid = True

            for i in range(1, len(selected)):
                previous = selected[i - 1]
                current = selected[i]

                if (
                    current["day_of_week"] != previous["day_of_week"]
                    or current["period_number"]
                    != previous["period_number"] + 1
                    or previous["period_number"] == 3
                ):
                    valid = False
                    break

            if valid:
                block_candidates.append(selected)

        candidates.append(block_candidates)

    def solve(index: int):
        if index == len(blocks):
            return True

        block = blocks[index]
        course = block["course"]
        faculty_id = block["faculty_id"]
        classroom_id = block["classroom_id"]

        for selected in candidates[index]:
            day = selected[0]["day_of_week"]

            if (course["course_id"], day) in course_day_occupied:
                continue

            keys = [
                (slot["day_of_week"], slot["period_number"])
                for slot in selected
            ]

            if any(
                key in occupied
                or (faculty_id, *key) in faculty_occupied
                or (classroom_id, *key) in classroom_occupied
                for key in keys
            ):
                continue

            conflict = False

            for slot in selected:
                try:
                    check_timetable_conflicts(
                        batch_id=batch_id,
                        faculty_id=faculty_id,
                        faculty_name=block["faculty_name"],
                        classroom_id=classroom_id,
                        course=course,
                        day_of_week=slot["day_of_week"],
                        start_time=slot["start_time"],
                        end_time=slot["end_time"],
                        academic_year=academic_year,
                        db=db
                    )
                except HTTPException as exc:
                    if exc.status_code == 409:
                        conflict = True
                        break
                    raise

            if conflict:
                continue

            for key in keys:
                occupied.add(key)
                faculty_occupied.add((faculty_id, *key))
                classroom_occupied.add((classroom_id, *key))

            course_day_occupied.add((course["course_id"], day))

            for slot in selected:
                selected_schedule.append({
                    "batch_id": batch_id,
                    "course_id": course["course_id"],
                    "faculty_id": faculty_id,
                    "classroom_id": classroom_id,
                    "day_of_week": slot["day_of_week"],
                    "start_time": slot["start_time"],
                    "end_time": slot["end_time"],
                    "academic_year": academic_year
                })

            if solve(index + 1):
                return True

            for _ in selected:
                selected_schedule.pop()

            for key in keys:
                occupied.remove(key)
                faculty_occupied.remove((faculty_id, *key))
                classroom_occupied.remove((classroom_id, *key))

            course_day_occupied.remove((course["course_id"], day))

        return False

    if not solve(0):
        raise HTTPException(
            409,
            "A complete timetable could not be generated with the "
            "available faculty, classrooms and laboratories. "
            "Review the batch workload, room capacity and existing "
            "timetable entries."
        )

    return selected_schedule


# =========================================================
# GET TIMETABLE OPTIONS
# =========================================================

@router.get("/options")
def get_timetable_options(
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    batches = db.execute(
        text("""
            SELECT
                sb.batch_id,
                sb.batch_name,
                sb.program_id,
                p.program_name,
                p.department_id,
                sb.semester,
                sb.academic_year,
                sb.section,
                sb.capacity,
                sb.status,
                sb.home_classroom_id,
                cl.room_number AS home_classroom_number,
                cl.room_type AS home_classroom_type,
                b.building_name AS home_building_name
            FROM student_batches sb
            JOIN programs p
                ON p.program_id = sb.program_id
            LEFT JOIN classrooms cl
                ON cl.classroom_id = sb.home_classroom_id
            LEFT JOIN buildings b
                ON b.building_id = cl.building_id
            ORDER BY p.program_name, sb.semester, sb.section
        """)
    ).mappings().all()

    courses = db.execute(
        text("""
            SELECT
                c.course_id,
                c.course_code,
                c.course_name,
                c.semester,
                c.program_id,
                p.program_name,
                p.department_id,
                c.faculty_id,
                f.first_name || ' ' || f.last_name AS faculty_name,
                c.course_type,
                c.weekly_periods,
                c.credits
            FROM courses c
            JOIN programs p
                ON p.program_id = c.program_id
            LEFT JOIN faculty f
                ON f.faculty_id = c.faculty_id
            ORDER BY p.program_name, c.semester, c.course_code
        """)
    ).mappings().all()

    faculty = db.execute(
        text("""
            SELECT
                faculty_id,
                employee_id,
                first_name,
                last_name,
                designation,
                department_id
            FROM faculty
            ORDER BY first_name, last_name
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
                cl.lab_specialization,
                b.building_name,
                cd.department_id,
                cd.allocation_type
            FROM classrooms cl
            JOIN buildings b
                ON b.building_id = cl.building_id
            LEFT JOIN classroom_departments cd
                ON cd.classroom_id = cl.classroom_id
            ORDER BY b.building_name, cl.room_number
        """)
    ).mappings().all()

    academic_years = db.execute(
        text("""
            SELECT DISTINCT academic_year
            FROM student_batches
            ORDER BY academic_year DESC
        """)
    ).scalars().all()

    if not academic_years:
        academic_years = ["2026-27"]

    return {
        "batches": [dict(row) for row in batches],
        "courses": [dict(row) for row in courses],
        "faculty": [dict(row) for row in faculty],
        "classrooms": [dict(row) for row in classrooms],
        "days": WORKING_DAYS + ["Saturday"],
        "academic_years": academic_years
    }


# =========================================================
# BULK TIMETABLE PREVIEW
# =========================================================

@router.post("/bulk/preview")
def preview_bulk_timetable(
    payload: BulkTimetablePreviewRequest,
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    batch = get_batch_details(payload.batch_id, db)

    validate_batch_academic_year(
        batch,
        payload.academic_year
    )

    assignments = prepare_automatic_bulk_assignments(
        batch,
        db
    )

    schedule = generate_weekly_schedule(
        assignments,
        payload.batch_id,
        payload.academic_year,
        db
    )

    course_lookup = {
        item["course"]["course_id"]: item
        for item in assignments
    }

    entries = []

    for entry in schedule:
        assignment = course_lookup[entry["course_id"]]

        entries.append({
            **entry,
            "course_code": assignment["course"]["course_code"],
            "course_name": assignment["course"]["course_name"],
            "course_type": assignment["course"]["course_type"],
            "faculty_name": assignment["faculty_name"],
            "classroom_name": assignment["classroom_name"],
            "room_type": assignment["room_type"]
        })

    return {
        "message": "Weekly timetable preview generated successfully.",
        "batch": batch,
        "total_periods": len(entries),
        "assignments": [
            {
                "course_id": item["course"]["course_id"],
                "course_code": item["course"]["course_code"],
                "course_name": item["course"]["course_name"],
                "course_type": item["course"]["course_type"],
                "weekly_periods": item["course"]["weekly_periods"],
                "faculty_id": item["faculty_id"],
                "faculty_name": item["faculty_name"],
                "classroom_id": item["classroom_id"],
                "classroom_name": item["classroom_name"],
                "room_type": item["room_type"]
            }
            for item in assignments
        ],
        "entries": entries
    }


# =========================================================
# BULK TIMETABLE SAVE
# =========================================================

@router.post("/bulk/generate")
def generate_bulk_timetable(
    payload: BulkTimetableGenerateRequest,
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    batch = get_batch_details(payload.batch_id, db)

    validate_batch_academic_year(
        batch,
        payload.academic_year
    )

    existing_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM timetables
            WHERE batch_id = :batch_id
              AND academic_year = :academic_year
        """),
        {
            "batch_id": payload.batch_id,
            "academic_year": payload.academic_year
        }
    ).scalar_one()

    if existing_count:
        raise HTTPException(
            409,
            "This batch already has timetable entries. Nothing was changed."
        )

    # Rebuild the automatic assignments on the server.
    # Do not trust faculty or classroom IDs supplied by the browser.
    assignments = prepare_automatic_bulk_assignments(
        batch,
        db
    )

    assignment_map = {
        item["course"]["course_id"]: item
        for item in assignments
    }

    course_details = {
        item["course"]["course_id"]: item["course"]
        for item in assignments
    }

    expected_periods = sum(
        item["course"]["weekly_periods"]
        for item in assignments
    )

    if len(payload.entries) != expected_periods:
        raise HTTPException(
            400,
            f"The timetable must contain exactly {expected_periods} periods."
        )

    actual_counts = {}

    for entry in payload.entries:
        if (
            entry.batch_id != payload.batch_id
            or entry.academic_year != payload.academic_year
        ):
            raise HTTPException(
                400,
                "Every entry must match the selected batch and academic year."
            )

        if entry.course_id not in assignment_map:
            raise HTTPException(
                400,
                f"Course {entry.course_id} is not part of this batch's curriculum."
            )

        assignment = assignment_map[entry.course_id]

        if entry.faculty_id != assignment["faculty_id"]:
            raise HTTPException(
                400,
                f"Faculty assignment for "
                f"{assignment['course']['course_code']} "
                "does not match the automatic assignment."
            )

        if entry.classroom_id != assignment["classroom_id"]:
            raise HTTPException(
                400,
                f"Classroom assignment for "
                f"{assignment['course']['course_code']} "
                "does not match the automatic room allocation."
            )

        validate_time_range(
            entry.start_time,
            entry.end_time
        )

        if (
            entry.day_of_week not in WORKING_DAYS
            or (entry.start_time, entry.end_time) not in PERIODS
        ):
            raise HTTPException(
                400,
                "Bulk timetable entries must use the defined "
                "Monday-Friday periods."
            )

        actual_counts[entry.course_id] = (
            actual_counts.get(entry.course_id, 0) + 1
        )

    # Verify each subject's weekly workload.
    for course_id, course in course_details.items():
        actual = actual_counts.get(course_id, 0)
        expected = course["weekly_periods"]

        if actual != expected:
            raise HTTPException(
                400,
                f"{course['course_code']} requires {expected} periods, "
                f"but {actual} were submitted."
            )

    # Verify practical sessions are consecutive double periods.
    for course_id, course in course_details.items():
        if course["course_type"] != "Practical":
            continue

        if course["weekly_periods"] % 2 != 0:
            raise HTTPException(
                400,
                f"Practical workload for {course['course_code']} must be even."
            )

        course_entries = [
            entry for entry in payload.entries
            if entry.course_id == course_id
        ]

        by_day = {}

        for entry in course_entries:
            by_day.setdefault(entry.day_of_week, []).append(entry)

        for day_entries in by_day.values():
            day_entries.sort(key=lambda entry: entry.start_time)

            if len(day_entries) % 2 != 0:
                raise HTTPException(
                    400,
                    f"Invalid practical periods for {course['course_code']}."
                )

            for index in range(0, len(day_entries), 2):
                first = day_entries[index]
                second = day_entries[index + 1]

                first_period = (
                    first.start_time,
                    first.end_time
                )
                second_period = (
                    second.start_time,
                    second.end_time
                )

                if (
                    first.end_time != second.start_time
                    or first_period not in PERIODS
                    or second_period not in PERIODS
                    or PERIODS.index(first_period) == 2
                    or PERIODS.index(second_period)
                    != PERIODS.index(first_period) + 1
                ):
                    raise HTTPException(
                        400,
                        f"Practical sessions for {course['course_code']} "
                        "must occupy two consecutive periods without "
                        "crossing lunch."
                    )

    # Validate conflicts within the submitted timetable and against
    # timetable entries already saved for other batches.
    for index, entry in enumerate(payload.entries):
        assignment = assignment_map[entry.course_id]

        for previous in payload.entries[:index]:
            if previous.day_of_week != entry.day_of_week:
                continue

            overlaps = (
                entry.start_time < previous.end_time
                and entry.end_time > previous.start_time
            )

            if not overlaps:
                continue

            previous_assignment = assignment_map[previous.course_id]

            if previous.batch_id == entry.batch_id:
                raise HTTPException(
                    409,
                    "The batch has overlapping periods in the submitted timetable."
                )

            if (
                assignment["faculty_id"]
                == previous_assignment["faculty_id"]
            ):
                raise HTTPException(
                    409,
                    "A faculty member has overlapping classes "
                    "in the submitted timetable."
                )

            if (
                assignment["classroom_id"]
                == previous_assignment["classroom_id"]
            ):
                raise HTTPException(
                    409,
                    "A classroom has overlapping classes "
                    "in the submitted timetable."
                )

        check_timetable_conflicts(
            batch_id=payload.batch_id,
            faculty_id=assignment["faculty_id"],
            faculty_name=assignment["faculty_name"],
            classroom_id=assignment["classroom_id"],
            course=course_details[entry.course_id],
            day_of_week=entry.day_of_week,
            start_time=entry.start_time,
            end_time=entry.end_time,
            academic_year=payload.academic_year,
            db=db
        )

    # Save all rows in one transaction.
    try:
        created_ids = []

        for entry in payload.entries:
            assignment = assignment_map[entry.course_id]

            timetable_id = db.execute(
                text("""
                    INSERT INTO timetables (
                        batch_id,
                        course_id,
                        classroom_id,
                        faculty_id,
                        day_of_week,
                        start_time,
                        end_time,
                        academic_year,
                        semester
                    )
                    VALUES (
                        :batch_id,
                        :course_id,
                        :classroom_id,
                        :faculty_id,
                        :day_of_week,
                        :start_time,
                        :end_time,
                        :academic_year,
                        :semester
                    )
                    RETURNING timetable_id
                """),
                {
                    "batch_id": payload.batch_id,
                    "course_id": entry.course_id,
                    "classroom_id": assignment["classroom_id"],
                    "faculty_id": assignment["faculty_id"],
                    "day_of_week": entry.day_of_week,
                    "start_time": entry.start_time,
                    "end_time": entry.end_time,
                    "academic_year": payload.academic_year,
                    "semester": batch["semester"]
                }
            ).scalar_one()

            created_ids.append(timetable_id)

        db.commit()

        return {
            "message": "Weekly timetable generated successfully.",
            "batch_id": payload.batch_id,
            "batch_name": batch["batch_name"],
            "total_periods": len(created_ids),
            "created_timetable_ids": created_ids
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "A timetable conflict or database constraint violation occurred. "
            "No timetable entries were saved."
        )

    except Exception:
        db.rollback()
        raise


# =========================================================
# GET ALL TIMETABLE ENTRIES
# =========================================================

@router.get("/")
def get_all_timetable_entries(
    academic_year: str | None = None,
    program_id: int | None = Query(default=None, gt=0),
    semester: int | None = Query(default=None, gt=0),
    batch_id: int | None = Query(default=None, gt=0),
    day_of_week: DayOfWeek | None = None,
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    results = db.execute(
        text("""
            SELECT
                t.timetable_id,
                t.batch_id,
                sb.batch_name,
                sb.section,
                t.course_id,
                c.course_code,
                c.course_name,
                c.course_type,
                c.weekly_periods,
                c.program_id,
                p.program_name,
                t.faculty_id,
                f.employee_id,
                f.first_name || ' ' || f.last_name AS faculty_name,
                t.classroom_id,
                cl.room_number,
                cl.room_type,
                b.building_name,
                cl.capacity,
                t.day_of_week,
                t.start_time,
                t.end_time,
                t.academic_year,
                t.semester
            FROM timetables t
            JOIN student_batches sb
                ON sb.batch_id = t.batch_id
            JOIN courses c
                ON c.course_id = t.course_id
            JOIN programs p
                ON p.program_id = c.program_id
            JOIN faculty f
                ON f.faculty_id = t.faculty_id
            JOIN classrooms cl
                ON cl.classroom_id = t.classroom_id
            JOIN buildings b
                ON b.building_id = cl.building_id
            WHERE (
                CAST(:academic_year AS VARCHAR) IS NULL
                OR t.academic_year = CAST(:academic_year AS VARCHAR)
            )
            AND (
                CAST(:program_id AS INTEGER) IS NULL
                OR c.program_id = CAST(:program_id AS INTEGER)
            )
            AND (
                CAST(:semester AS INTEGER) IS NULL
                OR t.semester = CAST(:semester AS INTEGER)
            )
            AND (
                CAST(:batch_id AS INTEGER) IS NULL
                OR t.batch_id = CAST(:batch_id AS INTEGER)
            )
            AND (
                CAST(:day_of_week AS VARCHAR) IS NULL
                OR t.day_of_week = CAST(:day_of_week AS VARCHAR)
            )
            ORDER BY
                CASE t.day_of_week
                    WHEN 'Monday' THEN 1
                    WHEN 'Tuesday' THEN 2
                    WHEN 'Wednesday' THEN 3
                    WHEN 'Thursday' THEN 4
                    WHEN 'Friday' THEN 5
                    WHEN 'Saturday' THEN 6
                    ELSE 7
                END,
                t.start_time,
                p.program_name,
                c.course_code
        """),
        {
            "academic_year": academic_year,
            "program_id": program_id,
            "semester": semester,
            "batch_id": batch_id,
            "day_of_week": day_of_week
        }
    ).mappings().all()

    return [dict(row) for row in results]


# =========================================================
# GET ONE TIMETABLE ENTRY
# =========================================================

@router.get("/{timetable_id}")
def get_timetable_by_id(
    timetable_id: int,
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    return get_timetable_entry(timetable_id, db)


# =========================================================
# CREATE INDIVIDUAL TIMETABLE ENTRY
# =========================================================

@router.post("/")
def create_timetable_entry(
    payload: TimetableCreate,
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    validate_time_range(payload.start_time, payload.end_time)

    batch = get_batch_details(payload.batch_id, db)
    validate_batch_academic_year(batch, payload.academic_year)

    course = get_course_details(payload.course_id, batch, db)

    faculty = get_faculty_details(
        payload.faculty_id,
        course,
        batch,
        db
    )

    classroom = verify_classroom(
        payload.classroom_id,
        batch,
        course,
        db
    )

    check_timetable_conflicts(
        batch_id=payload.batch_id,
        faculty_id=faculty["faculty_id"],
        faculty_name=(
            f"{faculty['first_name']} "
            f"{faculty['last_name'] or ''}"
        ).strip(),
        classroom_id=classroom["classroom_id"],
        course=course,
        day_of_week=payload.day_of_week,
        start_time=payload.start_time,
        end_time=payload.end_time,
        academic_year=payload.academic_year,
        db=db
    )

    try:
        timetable_id = db.execute(
            text("""
                INSERT INTO timetables (
                    batch_id, course_id, classroom_id, faculty_id,
                    day_of_week, start_time, end_time,
                    academic_year, semester
                )
                VALUES (
                    :batch_id, :course_id, :classroom_id, :faculty_id,
                    :day_of_week, :start_time, :end_time,
                    :academic_year, :semester
                )
                RETURNING timetable_id
            """),
            {
                "batch_id": payload.batch_id,
                "course_id": payload.course_id,
                "classroom_id": classroom["classroom_id"],
                "faculty_id": faculty["faculty_id"],
                "day_of_week": payload.day_of_week,
                "start_time": payload.start_time,
                "end_time": payload.end_time,
                "academic_year": payload.academic_year,
                "semester": batch["semester"]
            }
        ).scalar_one()

        db.commit()

        return {
            "message": "Timetable entry created successfully",
            "timetable": get_timetable_entry(timetable_id, db)
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "A timetable conflict or database constraint violation occurred."
        )

    except Exception:
        db.rollback()
        raise


# =========================================================
# UPDATE TIMETABLE ENTRY
# =========================================================

@router.put("/{timetable_id}")
def update_timetable_entry(
    timetable_id: int,
    payload: TimetableUpdate,
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    existing = db.execute(
        text("""
            SELECT timetable_id
            FROM timetables
            WHERE timetable_id = :timetable_id
        """),
        {"timetable_id": timetable_id}
    ).first()

    if not existing:
        raise HTTPException(404, "Timetable entry not found")

    attendance_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM attendance
            WHERE timetable_id = :timetable_id
        """),
        {"timetable_id": timetable_id}
    ).scalar_one()

    if attendance_count:
        raise HTTPException(
            409,
            "This timetable entry already has attendance records. "
            "It cannot be modified."
        )

    validate_time_range(payload.start_time, payload.end_time)

    batch = get_batch_details(payload.batch_id, db)
    validate_batch_academic_year(batch, payload.academic_year)

    course = get_course_details(payload.course_id, batch, db)

    faculty = get_faculty_details(
        payload.faculty_id,
        course,
        batch,
        db
    )

    classroom = verify_classroom(
        payload.classroom_id,
        batch,
        course,
        db
    )

    check_timetable_conflicts(
        batch_id=payload.batch_id,
        faculty_id=faculty["faculty_id"],
        faculty_name=(
            f"{faculty['first_name']} "
            f"{faculty['last_name'] or ''}"
        ).strip(),
        classroom_id=classroom["classroom_id"],
        course=course,
        day_of_week=payload.day_of_week,
        start_time=payload.start_time,
        end_time=payload.end_time,
        academic_year=payload.academic_year,
        db=db,
        exclude_timetable_id=timetable_id
    )

    try:
        db.execute(
            text("""
                UPDATE timetables
                SET
                    batch_id = :batch_id,
                    course_id = :course_id,
                    classroom_id = :classroom_id,
                    faculty_id = :faculty_id,
                    day_of_week = :day_of_week,
                    start_time = :start_time,
                    end_time = :end_time,
                    academic_year = :academic_year,
                    semester = :semester
                WHERE timetable_id = :timetable_id
            """),
            {
                "timetable_id": timetable_id,
                "batch_id": payload.batch_id,
                "course_id": payload.course_id,
                "classroom_id": classroom["classroom_id"],
                "faculty_id": faculty["faculty_id"],
                "day_of_week": payload.day_of_week,
                "start_time": payload.start_time,
                "end_time": payload.end_time,
                "academic_year": payload.academic_year,
                "semester": batch["semester"]
            }
        )

        db.commit()

        return {
            "message": "Timetable entry updated successfully",
            "timetable": get_timetable_entry(timetable_id, db)
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "A timetable conflict or database constraint violation occurred."
        )

    except Exception:
        db.rollback()
        raise


# =========================================================
# DELETE TIMETABLE ENTRY
# =========================================================

@router.delete("/{timetable_id}")
def delete_timetable_entry(
    timetable_id: int,
    current_user=Depends(require_roles("Admin")),
    db: Session = Depends(get_db)
):
    existing = db.execute(
        text("""
            SELECT timetable_id
            FROM timetables
            WHERE timetable_id = :timetable_id
        """),
        {"timetable_id": timetable_id}
    ).first()

    if not existing:
        raise HTTPException(404, "Timetable entry not found")

    attendance_count = db.execute(
        text("""
            SELECT COUNT(*)
            FROM attendance
            WHERE timetable_id = :timetable_id
        """),
        {"timetable_id": timetable_id}
    ).scalar_one()

    if attendance_count:
        raise HTTPException(
            409,
            f"This timetable entry cannot be deleted because "
            f"{attendance_count} attendance record(s) are linked to it."
        )

    try:
        db.execute(
            text("""
                DELETE FROM timetables
                WHERE timetable_id = :timetable_id
            """),
            {"timetable_id": timetable_id}
        )

        db.commit()

        return {
            "message": "Timetable entry deleted successfully",
            "timetable_id": timetable_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            409,
            "This timetable entry cannot be deleted because "
            "it is referenced by another record."
        )

    except Exception:
        db.rollback()
        raise
