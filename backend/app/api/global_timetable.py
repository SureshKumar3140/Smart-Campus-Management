from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text, bindparam
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles
from app.algorithms.global_schedule_solver import (
    solve_global_schedule,
    GlobalScheduleSearchLimitError,
    WORKING_DAYS,
    PERIODS,
)
from app.api.admin_timetable import get_department_lab_specialization

router = APIRouter(prefix="/admin/timetable/global", tags=["Global Timetable Management"])


class GlobalTimetableRequest(BaseModel):
    academic_year: str = Field(min_length=4, max_length=20)


def get_active_batches(academic_year: str, db: Session):
    rows = db.execute(text("""
        SELECT sb.batch_id, sb.batch_name, sb.program_id, sb.semester,
               sb.academic_year, sb.capacity, sb.home_classroom_id,
               p.program_name, p.department_id,
               COUNT(bs.student_id)::integer AS enrolled_count
        FROM student_batches sb
        JOIN programs p ON p.program_id = sb.program_id
        LEFT JOIN batch_students bs ON bs.batch_id = sb.batch_id
        WHERE sb.academic_year = :academic_year AND sb.status = 'Active'
        GROUP BY sb.batch_id, p.program_name, p.department_id
        ORDER BY p.program_name, sb.semester, sb.batch_name
    """), {"academic_year": academic_year}).mappings().all()
    if not rows:
        raise HTTPException(404, f"No active batches found for academic year {academic_year}.")
    return [dict(row) for row in rows]


def get_existing_entries(academic_year: str, db: Session):
    rows = db.execute(text("""
        SELECT t.timetable_id, t.batch_id, t.course_id, t.faculty_id,
               t.classroom_id, t.day_of_week, t.start_time, t.end_time,
               t.academic_year, t.semester, c.course_code, c.course_name,
               c.course_type, sb.batch_name, cl.room_number, cl.room_type
        FROM timetables t
        LEFT JOIN courses c ON c.course_id = t.course_id
        LEFT JOIN student_batches sb ON sb.batch_id = t.batch_id
        LEFT JOIN classrooms cl ON cl.classroom_id = t.classroom_id
        WHERE t.academic_year = :academic_year
        ORDER BY t.day_of_week, t.start_time, t.timetable_id
    """), {"academic_year": academic_year}).mappings().all()
    entries = [dict(row) for row in rows]
    for entry in entries:
        if entry["batch_name"] is None:
            raise HTTPException(409, f"Saved timetable entry {entry['timetable_id']} references a missing batch.")
        if entry["course_code"] is None:
            raise HTTPException(409, f"Saved timetable entry {entry['timetable_id']} references a missing course.")
        if entry["day_of_week"] is None or entry["start_time"] is None or entry["end_time"] is None:
            raise HTTPException(409, f"Saved timetable entry {entry['timetable_id']} has invalid day/time information.")
        if entry["faculty_id"] is None or entry["classroom_id"] is None:
            raise HTTPException(409, f"Saved timetable entry {entry['timetable_id']} has no faculty or classroom assignment.")
    return entries


def _get_department_rooms(db: Session, department_id: int, room_type: str, enrolled: int):
    rows = db.execute(text("""
        SELECT DISTINCT cl.classroom_id, cl.room_number, cl.room_type,
               cl.capacity, cl.lab_specialization
        FROM classrooms cl
        JOIN classroom_departments cd ON cd.classroom_id = cl.classroom_id
        WHERE cd.department_id = :department_id
          AND cl.room_type = :room_type
          AND cl.capacity >= :required_capacity
        ORDER BY cl.classroom_id
    """), {
        "department_id": department_id,
        "room_type": room_type,
        "required_capacity": max(int(enrolled), 1),
    }).mappings().all()
    return [dict(row) for row in rows]


def get_course_room_options(batch: dict, course: dict, db: Session):
    course_type = course["course_type"]
    department_id = batch["department_id"]
    enrolled = int(batch.get("enrolled_count") or 0)
    required = max(enrolled, 1)

    if course_type == "Project":
        home_id = batch.get("home_classroom_id")
        if not home_id:
            raise HTTPException(400, f"No home classroom assigned to {batch['batch_name']}.")
        rows = db.execute(text("""
            SELECT cl.classroom_id, cl.room_number, cl.room_type, cl.capacity
            FROM classrooms cl
            JOIN classroom_departments cd ON cd.classroom_id = cl.classroom_id
            WHERE cl.classroom_id = :room_id
              AND cd.department_id = :department_id
              AND cl.room_type = 'Classroom'
              AND cl.capacity >= :required_capacity
        """), {"room_id": home_id, "department_id": department_id,
               "required_capacity": required}).mappings().all()
        if not rows:
            raise HTTPException(400, f"Home classroom is unsuitable for {batch['batch_name']} based on current enrolment ({enrolled}).")
        return [dict(row) for row in rows]

    if course_type == "Practical":
        specialization = get_department_lab_specialization(department_id)
        rows = db.execute(text("""
            SELECT DISTINCT cl.classroom_id, cl.room_number, cl.room_type, cl.capacity
            FROM classrooms cl
            JOIN classroom_departments cd ON cd.classroom_id = cl.classroom_id
            WHERE cd.department_id = :department_id
              AND cl.room_type = 'Laboratory'
              AND cl.capacity >= :required_capacity
              AND (cl.lab_specialization = :specialization
                   OR cl.lab_specialization = 'General Purpose')
            ORDER BY cl.classroom_id
        """), {"department_id": department_id, "specialization": specialization,
               "required_capacity": required}).mappings().all()
        if not rows:
            raise HTTPException(400, f"No suitable {specialization} laboratory can accommodate the {enrolled} enrolled students in {batch['batch_name']}.")
        return [dict(row) for row in rows]

    if course_type == "Seminar":
        rooms = _get_department_rooms(db, department_id, "Seminar Hall", enrolled)
        if not rooms:
            raise HTTPException(400, f"No suitable seminar hall can accommodate the {enrolled} enrolled students in {batch['batch_name']}.")
        return rooms

    if course_type == "Theory":
        home_id = batch.get("home_classroom_id")
        # Theory can use shared classrooms first, then seminar halls, then
        # laboratories as controlled overflow. Physical room IDs are shared
        # resources across departments and are conflict-checked globally.
        classrooms = _get_department_rooms(db, department_id, "Classroom", enrolled)
        seminars = _get_department_rooms(db, department_id, "Seminar Hall", enrolled)
        labs = _get_department_rooms(db, department_id, "Laboratory", enrolled)
        ordered = []
        seen = set()
        if home_id:
            for room in classrooms:
                if room["classroom_id"] == home_id:
                    ordered.append(room)
                    seen.add(room["classroom_id"])
                    break
        for collection in (classrooms, seminars, labs):
            for room in collection:
                if room["classroom_id"] not in seen:
                    ordered.append(room)
                    seen.add(room["classroom_id"])
        if not ordered:
            raise HTTPException(400, f"No suitable teaching room can accommodate {enrolled} enrolled students in {batch['batch_name']}.")
        return ordered

    raise HTTPException(400, f"Unsupported course type: {course_type}.")


def get_project_blocks(remaining_periods: int):
    if remaining_periods < 0:
        raise ValueError("Remaining periods cannot be negative.")
    if remaining_periods == 3:
        return [2, 1]
    if remaining_periods == 4:
        return [2, 2]
    blocks = []
    while remaining_periods >= 2:
        blocks.append(2)
        remaining_periods -= 2
    if remaining_periods:
        blocks.append(1)
    return blocks


def build_global_sessions(batches: list[dict], existing: list[dict], db: Session):
    existing_counts = {}
    for entry in existing:
        key = (entry["batch_id"], entry["course_id"])
        existing_counts[key] = existing_counts.get(key, 0) + 1

    sessions, course_summary = [], []
    for batch in batches:
        courses = db.execute(text("""
            SELECT c.course_id, c.course_code, c.course_name, c.course_type,
                   c.weekly_periods, c.faculty_id, f.first_name, f.last_name,
                   f.department_id AS faculty_department_id
            FROM courses c
            LEFT JOIN faculty f ON f.faculty_id = c.faculty_id
            WHERE c.program_id = :program_id AND c.semester = :semester
            ORDER BY c.course_code
        """), {"program_id": batch["program_id"], "semester": batch["semester"]}).mappings().all()
        if not courses:
            raise HTTPException(400, f"No courses configured for {batch['batch_name']}.")

        for raw in courses:
            course = dict(raw)
            code = course["course_code"]
            weekly = course["weekly_periods"]
            if not course["course_type"] or weekly is None or weekly <= 0:
                raise HTTPException(400, f"Invalid workload configuration for {code}.")
            if not course["faculty_id"] or not course["faculty_department_id"]:
                raise HTTPException(400, f"No valid faculty assigned to {code}.")
            if course["faculty_department_id"] != batch["department_id"]:
                raise HTTPException(400, f"Faculty department mismatch for {code}.")

            key = (batch["batch_id"], course["course_id"])
            already = existing_counts.get(key, 0)
            if already > weekly:
                raise HTTPException(409, f"{code} already has {already} timetable entries, exceeding its {weekly}-period workload.")
            remaining = weekly - already
            course_summary.append({
                "batch_id": batch["batch_id"], "batch_name": batch["batch_name"],
                "program_name": batch["program_name"], "semester": batch["semester"],
                "course_id": course["course_id"], "course_code": code,
                "course_name": course["course_name"], "course_type": course["course_type"],
                "faculty_id": course["faculty_id"], "weekly_periods": weekly,
                "existing_periods": already, "remaining_periods": remaining,
            })
            if remaining == 0:
                continue

            room_options = get_course_room_options(batch, course, db)
            if course["course_type"] == "Practical":
                if remaining % 2:
                    raise HTTPException(400, f"Remaining practical workload for {code} must be even. Review its existing timetable entries.")
                block_sizes = [2] * (remaining // 2)
            elif course["course_type"] == "Project":
                block_sizes = get_project_blocks(remaining)
            else:
                block_sizes = [1] * remaining

            faculty_name = f"{course['first_name'] or ''} {course['last_name'] or ''}".strip()
            if not faculty_name:
                raise HTTPException(400, f"Faculty name is missing for {code}.")
            for number, duration in enumerate(block_sizes, start=1):
                sessions.append({
                    "session_id": f"{batch['batch_id']}-{course['course_id']}-{number}",
                    "batch_id": batch["batch_id"], "batch_name": batch["batch_name"],
                    "course_id": course["course_id"], "course_code": code,
                    "course_name": course["course_name"], "course_type": course["course_type"],
                    "faculty_id": course["faculty_id"], "faculty_name": faculty_name,
                    "room_options": room_options, "duration": duration,
                })
    return sessions, course_summary


def expand_scheduled_blocks(blocks: list[dict]):
    expanded = []
    for block in blocks:
        day = block["day_of_week"]
        if day not in WORKING_DAYS:
            raise ValueError(f"Invalid scheduled day: {day}")
        start_index = next((i for i, period in enumerate(PERIODS)
                            if period[0] == block["start_time"]), None)
        if start_index is None:
            raise ValueError(f"Unexpected period start time: {block['start_time']}")
        duration = block["duration"]
        if duration not in (1, 2):
            raise ValueError(f"Unsupported session duration: {duration}")
        last = start_index + duration - 1
        if last >= len(PERIODS) or block["end_time"] != PERIODS[last][1]:
            raise ValueError("Scheduled block end time does not match its duration.")
        if duration == 2 and PERIODS[start_index][1] != PERIODS[start_index + 1][0]:
            raise ValueError("A double-period block cannot cross lunch or a break.")
        for offset in range(duration):
            start, end = PERIODS[start_index + offset]
            expanded.append({
                "batch_id": block["batch_id"], "course_id": block["course_id"],
                "faculty_id": block["faculty_id"], "classroom_id": block["classroom_id"],
                "day_of_week": day, "start_time": start, "end_time": end,
            })
    return expanded


def _intervals_overlap(a_start, a_end, b_start, b_end):
    return a_start < b_end and b_start < a_end


def validate_generated_entries(new_entries: list[dict], existing_entries: list[dict], course_summary: list[dict]):
    all_entries = []
    for row in existing_entries:
        all_entries.append({key: row[key] for key in (
            "batch_id", "faculty_id", "classroom_id", "day_of_week", "start_time", "end_time")})
    generated_counts = {}
    for entry in new_entries:
        if entry["day_of_week"] not in WORKING_DAYS:
            raise HTTPException(409, "Generated timetable contains an invalid day.")
        if not any(entry["start_time"] == start and entry["end_time"] == end for start, end in PERIODS):
            raise HTTPException(409, "Generated timetable contains an invalid teaching period.")
        key = (entry["batch_id"], entry["course_id"])
        generated_counts[key] = generated_counts.get(key, 0) + 1
        all_entries.append({key: entry[key] for key in (
            "batch_id", "faculty_id", "classroom_id", "day_of_week", "start_time", "end_time")})

    for course in course_summary:
        key = (course["batch_id"], course["course_id"])
        actual, expected = generated_counts.get(key, 0), course["remaining_periods"]
        if actual != expected:
            raise HTTPException(409, f"Workload validation failed for {course['course_code']} in {course['batch_name']}: expected {expected}, generated {actual}.")

    resources = {}
    for row in all_entries:
        for resource_type, resource_id in (("batch", row["batch_id"]), ("faculty", row["faculty_id"]), ("classroom", row["classroom_id"])):
            key = (resource_type, resource_id, row["day_of_week"])
            resources.setdefault(key, []).append((row["start_time"], row["end_time"]))
    for (resource_type, resource_id, day), intervals in resources.items():
        intervals.sort(key=lambda item: item[0])
        previous_end = None
        for start, end in intervals:
            if previous_end is not None and start < previous_end:
                raise HTTPException(409, f"Timetable validation detected a {resource_type} conflict for {resource_id} on {day}. No entries were saved.")
            previous_end = max(previous_end, end) if previous_end is not None else end


def calculate_global_preview(academic_year: str, db: Session):
    batches = get_active_batches(academic_year, db)
    existing = get_existing_entries(academic_year, db)
    sessions, course_summary = build_global_sessions(batches, existing, db)
    fixed = [{key: row[key] for key in (
        "batch_id", "faculty_id", "classroom_id", "day_of_week", "start_time", "end_time")}
        for row in existing]

    try:
        blocks = solve_global_schedule(
            sessions, fixed, max_search_nodes=1_500_000, time_limit_seconds=180.0
        )
    except GlobalScheduleSearchLimitError as exc:
        raise HTTPException(503, "Global timetable search reached its processing limit. No timetable entries were changed. Review room, faculty and scheduling constraints before retrying.") from exc
    except ValueError as exc:
        raise HTTPException(409, f"Invalid existing timetable or scheduling input: {exc}") from exc
    if blocks is None:
        raise HTTPException(409, "A complete global timetable could not be generated. Available time slots, faculty or rooms may be insufficient.")

    try:
        entries = expand_scheduled_blocks(blocks)
    except ValueError as exc:
        raise HTTPException(409, f"Generated timetable validation failed: {exc}") from exc

    room_ids = list({entry["classroom_id"] for entry in entries})
    room_names = {}
    if room_ids:
        query = text("SELECT classroom_id, room_number, room_type FROM classrooms WHERE classroom_id IN :room_ids").bindparams(bindparam("room_ids", expanding=True))
        rows = db.execute(query, {"room_ids": room_ids}).mappings().all()
        room_names = {row["classroom_id"]: {"room_number": row["room_number"], "room_type": row["room_type"]} for row in rows}

    course_rows = db.execute(text("""
        SELECT c.course_id, c.course_code, c.course_name,
               COALESCE(NULLIF(TRIM(COALESCE(f.first_name, '') || ' ' || COALESCE(f.last_name, '')), ''), 'Unassigned') AS faculty_name
        FROM courses c LEFT JOIN faculty f ON f.faculty_id = c.faculty_id
    """)).mappings().all()
    course_lookup = {row["course_id"]: dict(row) for row in course_rows}
    batch_lookup = {row["batch_id"]: row for row in batches}
    for entry in entries:
        course, room, batch = course_lookup.get(entry["course_id"]), room_names.get(entry["classroom_id"]), batch_lookup.get(entry["batch_id"])
        if course is None or room is None or batch is None:
            raise HTTPException(409, "Unable to retrieve batch, course or room details for generated timetable.")
        entry.update({
            "batch_name": batch["batch_name"], "semester": batch["semester"],
            "program_name": batch["program_name"], "course_code": course["course_code"],
            "course_name": course["course_name"], "faculty_name": course["faculty_name"],
            "room_number": room["room_number"], "room_type": room["room_type"],
        })

    validate_generated_entries(entries, existing, course_summary)
    return {
        "academic_year": academic_year, "active_batches": len(batches),
        "existing_entries": len(existing), "new_entries": entries,
        "course_summary": course_summary, "total_new_periods": len(entries),
        "total_new_blocks": len(blocks),
    }


@router.post("/preview")
def preview_global_timetable(payload: GlobalTimetableRequest,
                             current_user=Depends(require_roles("Admin")),
                             db: Session = Depends(get_db)):
    return calculate_global_preview(payload.academic_year.strip(), db)


@router.post("/generate")
def generate_global_timetable(payload: GlobalTimetableRequest,
                              current_user=Depends(require_roles("Admin")),
                              db: Session = Depends(get_db)):
    academic_year = payload.academic_year.strip()
    try:
        lock_key = f"global_timetable:{academic_year}"
        db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:lock_key))"), {"lock_key": lock_key})
        preview = calculate_global_preview(academic_year, db)
        entries = preview["new_entries"]
        if not entries:
            db.commit()
            return {"message": "No new timetable entries were required.", "academic_year": academic_year,
                    "created_count": 0, "created_timetable_ids": []}

        insert_query = text("""
            INSERT INTO timetables (batch_id, course_id, classroom_id, faculty_id,
                day_of_week, start_time, end_time, academic_year, semester)
            SELECT :batch_id, :course_id, :classroom_id, :faculty_id,
                   :day_of_week, :start_time, :end_time, :academic_year, sb.semester
            FROM student_batches sb
            WHERE sb.batch_id = :batch_id AND sb.academic_year = :academic_year
              AND sb.status = 'Active'
            RETURNING timetable_id
        """)
        created_ids = []
        for entry in entries:
            timetable_id = db.execute(insert_query, {
                "batch_id": entry["batch_id"], "course_id": entry["course_id"],
                "classroom_id": entry["classroom_id"], "faculty_id": entry["faculty_id"],
                "day_of_week": entry["day_of_week"], "start_time": entry["start_time"],
                "end_time": entry["end_time"], "academic_year": academic_year,
            }).scalar_one_or_none()
            if timetable_id is None:
                raise HTTPException(409, "A batch is no longer active or could not be found while saving. The transaction will be rolled back.")
            created_ids.append(timetable_id)
        db.commit()
        return {"message": "Global timetable generated successfully.", "academic_year": academic_year,
                "active_batches": preview["active_batches"], "created_count": len(created_ids),
                "created_timetable_ids": created_ids}
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "A database timetable conflict occurred. The transaction was rolled back; no partial timetable was saved.") from exc
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise
