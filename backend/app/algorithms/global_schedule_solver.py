
"""Constraint-based weekly global timetable solver.

The solver treats existing timetable entries as immutable reservations.
New sessions are assigned to standard teaching periods and one of their
allowed physical rooms.

Scheduling strategy:
    1. Minimum Remaining Values (MRV)
    2. Dynamic degree tie-breaking
    3. Forward checking
    4. Backtracking
    5. In-place domain restoration using a trail

The solver avoids expensive dynamic LCV calculations and unnecessary
copies of all session domains during recursive search.
"""

from __future__ import annotations

from datetime import time
from time import monotonic
from typing import Any


# ============================================================
# 1. WORKING DAYS AND PERIODS
# ============================================================

WORKING_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
]

PERIODS = [
    (time(9, 0), time(9, 55)),
    (time(9, 55), time(10, 50)),
    (time(10, 50), time(11, 45)),
    (time(12, 15), time(13, 10)),
    (time(13, 10), time(14, 5)),
    (time(14, 5), time(15, 0)),
]


# ============================================================
# 2. EXCEPTIONS
# ============================================================

class GlobalScheduleSearchLimitError(RuntimeError):
    """Raised when the configured search node or time limit is reached."""


# ============================================================
# 3. TIME UTILITIES
# ============================================================

def _as_time(value: Any) -> time:
    """Convert supported time values into datetime.time."""

    if isinstance(value, time):
        return value.replace(tzinfo=None)

    if isinstance(value, str):
        parts = value.split(":")

        if len(parts) >= 2:
            return time(
                int(parts[0]),
                int(parts[1])
            )

    raise ValueError(f"Invalid time value: {value!r}")


def overlaps(
    start_a: Any,
    end_a: Any,
    start_b: Any,
    end_b: Any
) -> bool:
    """Check whether two time intervals overlap."""

    return (
        _as_time(start_a) < _as_time(end_b)
        and _as_time(start_b) < _as_time(end_a)
    )


def get_room_id(room: Any) -> int:
    """Extract a classroom ID from a room object or integer."""

    if isinstance(room, dict):
        value = room.get(
            "classroom_id",
            room.get(
                "room_id",
                room.get("id")
            )
        )
    else:
        value = room

    if value is None:
        raise ValueError(
            "A room option is missing its classroom_id."
        )

    return int(value)


def _period_index(start: Any) -> int | None:
    """Return the standard period index for a start time."""

    value = _as_time(start)

    for index, (period_start, _) in enumerate(PERIODS):
        if value == period_start:
            return index

    return None


# ============================================================
# 4. STANDARD TIME CANDIDATES
# ============================================================

def generate_time_candidates(duration: int) -> list[dict]:
    """
    Generate valid weekly time slots.

    Duration 1:
        One standard teaching period.

    Duration 2:
        Two consecutive periods on the same day.

    Double sessions cannot cross the lunch break.
    """

    if duration not in (1, 2):
        raise ValueError(
            "Session duration must be 1 or 2 periods."
        )

    candidates = []

    for day_index, day in enumerate(WORKING_DAYS):

        for index in range(len(PERIODS)):

            last = index + duration - 1

            if last >= len(PERIODS):
                continue

            if duration == 2:
                if PERIODS[index][1] != PERIODS[index + 1][0]:
                    continue

            candidates.append({
                "day_of_week": day,
                "start_time": PERIODS[index][0],
                "end_time": PERIODS[last][1],
                "duration": duration,
                "_day_index": day_index,
                "_period_index": index,
            })

    return candidates


# ============================================================
# 5. FIXED RESERVATION VALIDATION
# ============================================================

def validate_fixed_interval(reservation: dict) -> None:
    """
    Validate an existing timetable entry.

    Existing legacy entries do not need to follow the new 55-minute
    grid. They must, however, remain within working hours and outside
    the lunch break.
    """

    required = (
        "day_of_week",
        "start_time",
        "end_time",
    )

    if any(
        reservation.get(key) is None
        for key in required
    ):
        raise ValueError(
            "A fixed timetable reservation is missing its day or time."
        )

    day = reservation["day_of_week"]

    if day not in WORKING_DAYS:
        raise ValueError(
            f"Existing timetable entry has invalid day: {day}."
        )

    start = _as_time(reservation["start_time"])
    end = _as_time(reservation["end_time"])

    if start >= end:
        raise ValueError(
            "An existing timetable entry has an invalid time interval."
        )

    if start < time(9, 0) or end > time(15, 0):
        raise ValueError(
            "An existing timetable entry falls outside working hours."
        )

    if overlaps(
        start,
        end,
        time(11, 45),
        time(12, 15)
    ):
        raise ValueError(
            "An existing timetable entry overlaps the lunch break."
        )


def validate_generated_interval(entry: dict) -> None:
    """Validate a generated single or double teaching session."""

    start = _as_time(entry["start_time"])
    end = _as_time(entry["end_time"])

    valid_single = any(
        start == period_start and end == period_end
        for period_start, period_end in PERIODS
    )

    if valid_single:
        return

    valid_double = any(
        start == PERIODS[index][0]
        and end == PERIODS[index + 1][1]
        and PERIODS[index][1] == PERIODS[index + 1][0]
        for index in range(len(PERIODS) - 1)
    )

    if not valid_double:
        raise ValueError(
            "Generated session does not match the standard period grid."
        )


# ============================================================
# 6. RESOURCE CONFLICT DETECTION
# ============================================================

def _resource_conflict(a: dict, b: dict) -> bool:
    """
    Check whether two entries conflict because they share:
        - Batch
        - Faculty member
        - Physical classroom

    Entries on different days cannot overlap.
    """

    if a["day_of_week"] != b["day_of_week"]:
        return False

    same_resource = (
        (
            a.get("batch_id") is not None
            and a.get("batch_id") == b.get("batch_id")
        )
        or (
            a.get("faculty_id") is not None
            and a.get("faculty_id") == b.get("faculty_id")
        )
        or (
            a.get("classroom_id") is not None
            and a.get("classroom_id") == b.get("classroom_id")
        )
    )

    if not same_resource:
        return False

    return overlaps(
        a["start_time"],
        a["end_time"],
        b["start_time"],
        b["end_time"]
    )


def validate_fixed_reservations(
    reservations: list[dict]
) -> list[dict]:
    """
    Validate and normalize existing timetable reservations.

    Existing reservations are immutable and are never modified by
    the solver.
    """

    normalized = []

    for row in reservations or []:

        validate_fixed_interval(row)

        normalized.append({
            "batch_id": row.get("batch_id"),
            "faculty_id": row.get("faculty_id"),
            "classroom_id": row.get("classroom_id"),
            "day_of_week": row["day_of_week"],
            "start_time": _as_time(row["start_time"]),
            "end_time": _as_time(row["end_time"]),
        })

    # Check whether existing records already conflict.
    for index, first in enumerate(normalized):

        for second in normalized[index + 1:]:

            if _resource_conflict(first, second):
                raise ValueError(
                    "Existing timetable entries contain a batch, "
                    "faculty or room conflict."
                )

    return normalized


# ============================================================
# 7. SESSION NORMALIZATION
# ============================================================

def _normalize_sessions(
    sessions: list[dict]
) -> list[dict]:
    """Validate and normalize the requested scheduling sessions."""

    normalized = []
    seen_ids = set()

    for raw in sessions:

        row = dict(raw)

        required_fields = (
            "session_id",
            "batch_id",
            "course_id",
            "faculty_id",
            "duration",
            "room_options",
        )

        for field in required_fields:

            if field not in row or row[field] is None:
                raise ValueError(
                    f"A session is missing required field: {field}."
                )

        if row["session_id"] in seen_ids:
            raise ValueError(
                f"Duplicate session_id: {row['session_id']}."
            )

        seen_ids.add(row["session_id"])

        duration = int(row["duration"])

        if duration not in (1, 2):
            raise ValueError(
                "Session duration must be 1 or 2 periods."
            )

        room_ids = []

        for room in row["room_options"]:

            room_id = get_room_id(room)

            if room_id not in room_ids:
                room_ids.append(room_id)

        if not room_ids:
            raise ValueError(
                f"Session {row['session_id']} has no eligible room options."
            )

        row["duration"] = duration
        row["room_options"] = room_ids

        normalized.append(row)

    return normalized


# ============================================================
# 8. SCHEDULE OPTION CREATION
# ============================================================

def _make_option(
    session: dict,
    slot: dict,
    room_id: int
) -> dict:
    """Combine a session, time slot and classroom into one option."""

    return {
        "session_id": session["session_id"],
        "batch_id": session["batch_id"],
        "course_id": session["course_id"],
        "faculty_id": session["faculty_id"],
        "classroom_id": room_id,
        "day_of_week": slot["day_of_week"],
        "start_time": slot["start_time"],
        "end_time": slot["end_time"],
        "duration": session["duration"],
        "_day_index": slot["_day_index"],
        "_period_index": slot["_period_index"],
    }


def _option_conflicts(a: dict, b: dict) -> bool:
    """Check whether two candidate assignments conflict."""

    return _resource_conflict(a, b)


# ============================================================
# 9. GLOBAL TIMETABLE SOLVER
# ============================================================

def solve_global_schedule(
    sessions: list[dict],
    fixed_reservations: list[dict] | None = None,
    max_search_nodes: int = 1_500_000,
    time_limit_seconds: float = 180.0,
) -> list[dict] | None:
    """
    Generate a coordinated weekly timetable for all supplied sessions.

    Parameters
    ----------
    sessions:
        Scheduling sessions. Each session must contain:
        session_id, batch_id, course_id, faculty_id, duration,
        room_options.

    fixed_reservations:
        Existing timetable entries that cannot be changed.

    max_search_nodes:
        Maximum number of recursive search nodes.

    time_limit_seconds:
        Maximum allowed wall-clock search time.

    Returns
    -------
    list[dict] | None:
        A complete schedule if a solution is found.
        None if no valid solution exists within the search space.

    Raises
    ------
    GlobalScheduleSearchLimitError:
        When the configured search budget is exceeded.

    ValueError:
        When session or reservation data is invalid.
    """

    # --------------------------------------------------------
    # Step 1: Validate fixed reservations and sessions
    # --------------------------------------------------------

    fixed = validate_fixed_reservations(
        fixed_reservations or []
    )

    variables = _normalize_sessions(sessions)

    if not variables:
        return []

    count = len(variables)

    # --------------------------------------------------------
    # Step 2: Build legal domains
    # --------------------------------------------------------

    domains: list[list[dict]] = []

    for session in variables:

        slots = generate_time_candidates(
            session["duration"]
        )

        room_rank = {
            room_id: index
            for index, room_id in enumerate(
                session["room_options"]
            )
        }

        domain = []

        for room_id in session["room_options"]:

            for slot in slots:

                option = _make_option(
                    session,
                    slot,
                    room_id
                )

                # Exclude options that conflict with immutable
                # existing timetable entries.
                conflicts_with_fixed = any(
                    _option_conflicts(option, reservation)
                    for reservation in fixed
                )

                if not conflicts_with_fixed:
                    domain.append(option)

        # Deterministic ordering:
        # 1. Preferred room
        # 2. Weekday
        # 3. Period
        domain.sort(
            key=lambda option: (
                room_rank[option["classroom_id"]],
                option["_day_index"],
                option["_period_index"],
            )
        )

        if not domain:
            return None

        domains.append(domain)

    # --------------------------------------------------------
    # Step 3: Build constraint graph
    # --------------------------------------------------------

    neighbours = [
        set()
        for _ in range(count)
    ]

    for i in range(count):

        first = variables[i]
        first_rooms = set(first["room_options"])

        for j in range(i + 1, count):

            second = variables[j]

            shares_resource = (
                first["batch_id"] == second["batch_id"]
                or first["faculty_id"] == second["faculty_id"]
                or bool(
                    first_rooms.intersection(
                        second["room_options"]
                    )
                )
            )

            if shares_resource:

                neighbours[i].add(j)
                neighbours[j].add(i)

    # --------------------------------------------------------
    # Step 4: Initialize search state
    # --------------------------------------------------------

    assigned: dict[int, dict] = {}

    unassigned = set(
        range(count)
    )

    nodes = 0
    started = monotonic()

    # --------------------------------------------------------
    # Step 5: MRV + Dynamic Degree selection
    # --------------------------------------------------------

    def select_variable() -> int:
        """
        Select the next session.

        Priority:
            1. Minimum remaining domain size.
            2. Highest degree among unassigned variables.
            3. Longer sessions first.
            4. Fewer room options first.
            5. Original session order.
        """

        return min(
            unassigned,
            key=lambda idx: (
                len(domains[idx]),
                -len(
                    neighbours[idx].intersection(unassigned)
                ),
                -variables[idx]["duration"],
                len(variables[idx]["room_options"]),
                idx,
            )
        )

    # --------------------------------------------------------
    # Step 6: Recursive backtracking and forward checking
    # --------------------------------------------------------

    def search() -> bool:

        nonlocal nodes

        # A complete valid assignment has been found.
        if not unassigned:
            return True

        nodes += 1

        # Check elapsed time periodically to avoid unnecessary
        # timer calls on every recursive node.
        if nodes % 256 == 0:

            elapsed = monotonic() - started

            if (
                nodes > max_search_nodes
                or elapsed > time_limit_seconds
            ):
                raise GlobalScheduleSearchLimitError(
                    "Global timetable search exceeded its limit "
                    f"({nodes} nodes, {elapsed:.1f} seconds)."
                )

        if nodes > max_search_nodes:

            raise GlobalScheduleSearchLimitError(
                f"Global timetable search exceeded "
                f"{max_search_nodes} nodes."
            )

        chosen = select_variable()

        current_domain = domains[chosen]

        if not current_domain:
            return False

        # Mark the selected variable as assigned.
        unassigned.remove(chosen)

        # Candidate ordering is already deterministic.
        for option in current_domain:

            assigned[chosen] = option

            # Trail records only the domains modified in this
            # branch. This avoids copying every domain.
            trail: list[
                tuple[int, list[dict]]
            ] = []

            failed = False

            # ------------------------------------------------
            # Forward checking
            # ------------------------------------------------

            for neighbour in neighbours[chosen]:

                if neighbour not in unassigned:
                    continue

                old_domain = domains[neighbour]

                filtered_domain = [
                    candidate
                    for candidate in old_domain
                    if not _option_conflicts(
                        option,
                        candidate
                    )
                ]

                # No change: do not add this domain to the trail.
                if len(filtered_domain) == len(old_domain):
                    continue

                trail.append((
                    neighbour,
                    old_domain
                ))

                domains[neighbour] = filtered_domain

                # The selected option makes this branch impossible.
                if not filtered_domain:
                    failed = True
                    break

            # ------------------------------------------------
            # Recursive search
            # ------------------------------------------------

            if not failed and search():
                return True

            # ------------------------------------------------
            # Restore changed domains
            # ------------------------------------------------

            for neighbour, old_domain in reversed(trail):

                domains[neighbour] = old_domain

            assigned.pop(chosen, None)

        # Every candidate failed. Restore this variable so the
        # parent search level can try another candidate.
        unassigned.add(chosen)

        return False

    # --------------------------------------------------------
    # Step 7: Run the search
    # --------------------------------------------------------

    solution_found = search()

    if not solution_found:
        return None

    # --------------------------------------------------------
    # Step 8: Prepare API-compatible results
    # --------------------------------------------------------

    result = []

    for index in range(count):

        option = dict(
            assigned[index]
        )

        option.pop("_day_index", None)
        option.pop("_period_index", None)

        result.append(option)

    return result
