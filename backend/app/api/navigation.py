
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/navigation",
    tags=["Campus Navigation"]
)


# =========================================================
# SCHEMAS
# =========================================================

class LocationCreate(BaseModel):
    location_name: str = Field(min_length=2, max_length=100)
    building_id: Optional[int] = Field(default=None, gt=0)
    location_type: str = Field(min_length=2, max_length=50)
    description: Optional[str] = None


class LocationUpdate(LocationCreate):
    pass


class RouteCreate(BaseModel):
    source_location_id: int = Field(gt=0)
    destination_location_id: int = Field(gt=0)
    distance_meters: float = Field(gt=0)
    walking_time_minutes: Optional[int] = Field(default=None, gt=0)


class RouteUpdate(RouteCreate):
    pass


# =========================================================
# LOCATION HELPERS
# =========================================================

def get_location(db: Session, location_id: int):
    location = db.execute(
        text("""
            SELECT
                location_id,
                location_name,
                building_id,
                location_type,
                description
            FROM campus_locations
            WHERE location_id = :location_id
        """),
        {"location_id": location_id}
    ).mappings().first()

    if not location:
        raise HTTPException(
            status_code=404,
            detail="Campus location not found"
        )

    return location


def verify_building(db: Session, building_id: Optional[int]):
    if building_id is None:
        return

    building = db.execute(
        text("""
            SELECT building_id
            FROM buildings
            WHERE building_id = :building_id
        """),
        {"building_id": building_id}
    ).first()

    if not building:
        raise HTTPException(
            status_code=404,
            detail="Building not found"
        )


def verify_unique_location(
    db: Session,
    location_name: str,
    exclude_location_id: Optional[int] = None
):
    existing = db.execute(
        text("""
            SELECT location_id
            FROM campus_locations
            WHERE LOWER(TRIM(location_name)) =
                  LOWER(TRIM(:location_name))
              AND (
                  CAST(:exclude_id AS INTEGER) IS NULL
                  OR location_id <> :exclude_id
              )
            LIMIT 1
        """),
        {
            "location_name": location_name,
            "exclude_id": exclude_location_id
        }
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A campus location with this name already exists"
        )


def get_location_dependencies(db: Session, location_id: int):
    source_routes = db.execute(
        text("""
            SELECT COUNT(*)
            FROM campus_routes
            WHERE source_location_id = :location_id
        """),
        {"location_id": location_id}
    ).scalar_one()

    destination_routes = db.execute(
        text("""
            SELECT COUNT(*)
            FROM campus_routes
            WHERE destination_location_id = :location_id
        """),
        {"location_id": location_id}
    ).scalar_one()

    return {
        "source_routes": source_routes,
        "destination_routes": destination_routes,
        "total_routes": source_routes + destination_routes
    }


# =========================================================
# ROUTE HELPERS
# =========================================================

def get_route(db: Session, route_id: int):
    route = db.execute(
        text("""
            SELECT
                cr.route_id,
                cr.source_location_id,
                src.location_name AS source_location,
                cr.destination_location_id,
                dest.location_name AS destination_location,
                cr.distance_meters,
                cr.walking_time_minutes
            FROM campus_routes cr
            JOIN campus_locations src
                ON src.location_id = cr.source_location_id
            JOIN campus_locations dest
                ON dest.location_id = cr.destination_location_id
            WHERE cr.route_id = :route_id
        """),
        {"route_id": route_id}
    ).mappings().first()

    if not route:
        raise HTTPException(
            status_code=404,
            detail="Campus route not found"
        )

    return route


def verify_route_locations(
    db: Session,
    source_location_id: int,
    destination_location_id: int
):
    if source_location_id == destination_location_id:
        raise HTTPException(
            status_code=400,
            detail="Source and destination locations must be different"
        )

    get_location(db, source_location_id)
    get_location(db, destination_location_id)


def verify_unique_route(
    db: Session,
    source_location_id: int,
    destination_location_id: int,
    exclude_route_id: Optional[int] = None
):
    existing = db.execute(
        text("""
            SELECT route_id
            FROM campus_routes
            WHERE source_location_id = :source_location_id
              AND destination_location_id = :destination_location_id
              AND (
                  CAST(:exclude_id AS INTEGER) IS NULL
                  OR route_id <> :exclude_id
              )
            LIMIT 1
        """),
        {
            "source_location_id": source_location_id,
            "destination_location_id": destination_location_id,
            "exclude_id": exclude_route_id
        }
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A route already exists between these locations in this direction"
        )


# =========================================================
# LOCATION OPTIONS
# =========================================================

@router.get("/locations/options")
def get_location_options(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("Admin", "Student", "Faculty")
    )
):
    buildings = db.execute(
        text("""
            SELECT
                building_id,
                building_name,
                building_code
            FROM buildings
            ORDER BY building_name
        """)
    ).mappings().all()

    location_types = db.execute(
        text("""
            SELECT DISTINCT location_type
            FROM campus_locations
            ORDER BY location_type
        """)
    ).mappings().all()

    return {
        "buildings": [dict(row) for row in buildings],
        "location_types": [
            row["location_type"] for row in location_types
        ]
    }


# =========================================================
# GET ALL LOCATIONS
# =========================================================

@router.get("/locations")
def get_locations(
    search: Optional[str] = Query(default=None),
    building_id: Optional[int] = Query(default=None, gt=0),
    location_type: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("Admin", "Student", "Faculty")
    )
):
    rows = db.execute(
        text("""
            SELECT
                cl.location_id,
                cl.location_name,
                cl.building_id,
                b.building_name,
                b.building_code,
                cl.location_type,
                cl.description,

                (
                    SELECT COUNT(*)
                    FROM campus_routes cr
                    WHERE cr.source_location_id = cl.location_id
                       OR cr.destination_location_id = cl.location_id
                ) AS total_routes

            FROM campus_locations cl

            LEFT JOIN buildings b
                ON b.building_id = cl.building_id

            WHERE
                (
                    CAST(:search AS VARCHAR) IS NULL
                    OR cl.location_name ILIKE
                       '%' || CAST(:search AS VARCHAR) || '%'
                    OR COALESCE(cl.description, '') ILIKE
                       '%' || CAST(:search AS VARCHAR) || '%'
                )
                AND (
                    CAST(:building_id AS INTEGER) IS NULL
                    OR cl.building_id = CAST(:building_id AS INTEGER)
                )
                AND (
                    CAST(:location_type AS VARCHAR) IS NULL
                    OR cl.location_type = CAST(:location_type AS VARCHAR)
                )

            ORDER BY cl.location_name
        """),
        {
            "search": search.strip() if search else None,
            "building_id": building_id,
            "location_type": location_type
        }
    ).mappings().all()

    return {
        "total_locations": len(rows),
        "locations": [dict(row) for row in rows]
    }


# =========================================================
# GET LOCATION DETAILS
# =========================================================

@router.get("/locations/{location_id}")
def get_location_details(
    location_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("Admin", "Student", "Faculty")
    )
):
    location = get_location(db, location_id)

    routes = db.execute(
        text("""
            SELECT
                cr.route_id,
                cr.source_location_id,
                src.location_name AS source_location,
                cr.destination_location_id,
                dest.location_name AS destination_location,
                cr.distance_meters,
                cr.walking_time_minutes,
                CASE
                    WHEN cr.source_location_id = :location_id
                    THEN 'Outgoing'
                    ELSE 'Incoming'
                END AS route_direction

            FROM campus_routes cr

            JOIN campus_locations src
                ON src.location_id = cr.source_location_id

            JOIN campus_locations dest
                ON dest.location_id = cr.destination_location_id

            WHERE cr.source_location_id = :location_id
               OR cr.destination_location_id = :location_id

            ORDER BY cr.route_id
        """),
        {"location_id": location_id}
    ).mappings().all()

    building = None

    if location["building_id"] is not None:
        building = db.execute(
            text("""
                SELECT
                    building_id,
                    building_name,
                    building_code,
                    location AS building_address,
                    number_of_floors
                FROM buildings
                WHERE building_id = :building_id
            """),
            {"building_id": location["building_id"]}
        ).mappings().first()

    return {
        "location": dict(location),
        "building": dict(building) if building else None,
        "total_routes": len(routes),
        "routes": [dict(row) for row in routes]
    }


# =========================================================
# CREATE LOCATION - ADMIN
# =========================================================

@router.post("/locations")
def create_location(
    payload: LocationCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    location_name = payload.location_name.strip()
    location_type = payload.location_type.strip()

    verify_building(db, payload.building_id)

    verify_unique_location(
        db,
        location_name
    )

    try:
        result = db.execute(
            text("""
                INSERT INTO campus_locations (
                    location_name,
                    building_id,
                    location_type,
                    description
                )
                VALUES (
                    :location_name,
                    :building_id,
                    :location_type,
                    :description
                )
                RETURNING location_id
            """),
            {
                "location_name": location_name,
                "building_id": payload.building_id,
                "location_type": location_type,
                "description": (
                    payload.description.strip()
                    if payload.description and payload.description.strip()
                    else None
                )
            }
        )

        location_id = result.scalar_one()
        db.commit()

        return {
            "message": "Campus location created successfully",
            "location_id": location_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create location because of a database constraint"
        )


# =========================================================
# UPDATE LOCATION - ADMIN
# =========================================================

@router.put("/locations/{location_id}")
def update_location(
    location_id: int,
    payload: LocationUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_location(db, location_id)

    location_name = payload.location_name.strip()
    location_type = payload.location_type.strip()

    verify_building(db, payload.building_id)

    verify_unique_location(
        db,
        location_name,
        exclude_location_id=location_id
    )

    try:
        db.execute(
            text("""
                UPDATE campus_locations
                SET
                    location_name = :location_name,
                    building_id = :building_id,
                    location_type = :location_type,
                    description = :description
                WHERE location_id = :location_id
            """),
            {
                "location_id": location_id,
                "location_name": location_name,
                "building_id": payload.building_id,
                "location_type": location_type,
                "description": (
                    payload.description.strip()
                    if payload.description and payload.description.strip()
                    else None
                )
            }
        )

        db.commit()

        return {
            "message": "Campus location updated successfully",
            "location_id": location_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to update location because of a database constraint"
        )


# =========================================================
# DELETE LOCATION - ADMIN
# =========================================================

@router.delete("/locations/{location_id}")
def delete_location(
    location_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_location(db, location_id)

    dependencies = get_location_dependencies(db, location_id)

    if dependencies["total_routes"] > 0:
        raise HTTPException(
            status_code=409,
            detail=(
                "Cannot delete this location because it is used by "
                f"{dependencies['total_routes']} campus route(s). "
                "Delete or reassign those routes first."
            )
        )

    try:
        db.execute(
            text("""
                DELETE FROM campus_locations
                WHERE location_id = :location_id
            """),
            {"location_id": location_id}
        )

        db.commit()

        return {
            "message": "Campus location deleted successfully"
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This location is referenced by another database record"
        )


# =========================================================
# ROUTE OPTIONS
# =========================================================

@router.get("/routes/options")
def get_route_options(
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("Admin", "Student", "Faculty")
    )
):
    locations = db.execute(
        text("""
            SELECT
                location_id,
                location_name,
                location_type,
                building_id
            FROM campus_locations
            ORDER BY location_name
        """)
    ).mappings().all()

    return {
        "locations": [dict(row) for row in locations]
    }


# =========================================================
# GET ALL ROUTES
# =========================================================

@router.get("/routes")
def get_routes(
    source_location_id: Optional[int] = Query(default=None, gt=0),
    destination_location_id: Optional[int] = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("Admin", "Student", "Faculty")
    )
):
    rows = db.execute(
        text("""
            SELECT
                cr.route_id,
                cr.source_location_id,
                src.location_name AS source_location,
                src.location_type AS source_location_type,

                cr.destination_location_id,
                dest.location_name AS destination_location,
                dest.location_type AS destination_location_type,

                cr.distance_meters,
                cr.walking_time_minutes

            FROM campus_routes cr

            JOIN campus_locations src
                ON src.location_id = cr.source_location_id

            JOIN campus_locations dest
                ON dest.location_id = cr.destination_location_id

            WHERE
                (
                    CAST(:source_id AS INTEGER) IS NULL
                    OR cr.source_location_id = CAST(:source_id AS INTEGER)
                )
                AND (
                    CAST(:destination_id AS INTEGER) IS NULL
                    OR cr.destination_location_id =
                       CAST(:destination_id AS INTEGER)
                )

            ORDER BY cr.distance_meters
        """),
        {
            "source_id": source_location_id,
            "destination_id": destination_location_id
        }
    ).mappings().all()

    return {
        "total_routes": len(rows),
        "routes": [dict(row) for row in rows]
    }


# =========================================================
# LOOK UP ROUTE BETWEEN TWO LOCATIONS
# =========================================================

@router.get("/routes/lookup")
def lookup_route(
    source_location_id: int = Query(gt=0),
    destination_location_id: int = Query(gt=0),
    db: Session = Depends(get_db),
    current_user=Depends(
        require_roles("Admin", "Student", "Faculty")
    )
):
    verify_route_locations(
        db,
        source_location_id,
        destination_location_id
    )

    route = db.execute(
        text("""
            SELECT
                cr.route_id,
                cr.source_location_id,
                src.location_name AS source_location,
                cr.destination_location_id,
                dest.location_name AS destination_location,
                cr.distance_meters,
                cr.walking_time_minutes

            FROM campus_routes cr

            JOIN campus_locations src
                ON src.location_id = cr.source_location_id

            JOIN campus_locations dest
                ON dest.location_id = cr.destination_location_id

            WHERE cr.source_location_id = :source_id
              AND cr.destination_location_id = :destination_id
        """),
        {
            "source_id": source_location_id,
            "destination_id": destination_location_id
        }
    ).mappings().first()

    if not route:
        raise HTTPException(
            status_code=404,
            detail="No direct route exists between these locations"
        )

    return {
        "route": dict(route)
    }


# =========================================================
# CREATE ROUTE - ADMIN
# =========================================================

@router.post("/routes")
def create_route(
    payload: RouteCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    verify_route_locations(
        db,
        payload.source_location_id,
        payload.destination_location_id
    )

    verify_unique_route(
        db,
        payload.source_location_id,
        payload.destination_location_id
    )

    try:
        result = db.execute(
            text("""
                INSERT INTO campus_routes (
                    source_location_id,
                    destination_location_id,
                    distance_meters,
                    walking_time_minutes
                )
                VALUES (
                    :source_location_id,
                    :destination_location_id,
                    :distance_meters,
                    :walking_time_minutes
                )
                RETURNING route_id
            """),
            {
                "source_location_id": payload.source_location_id,
                "destination_location_id": payload.destination_location_id,
                "distance_meters": payload.distance_meters,
                "walking_time_minutes": payload.walking_time_minutes
            }
        )

        route_id = result.scalar_one()
        db.commit()

        return {
            "message": "Campus route created successfully",
            "route_id": route_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create route because of a database constraint"
        )


# =========================================================
# UPDATE ROUTE - ADMIN
# =========================================================

@router.put("/routes/{route_id}")
def update_route(
    route_id: int,
    payload: RouteUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_route(db, route_id)

    verify_route_locations(
        db,
        payload.source_location_id,
        payload.destination_location_id
    )

    verify_unique_route(
        db,
        payload.source_location_id,
        payload.destination_location_id,
        exclude_route_id=route_id
    )

    try:
        db.execute(
            text("""
                UPDATE campus_routes
                SET
                    source_location_id = :source_location_id,
                    destination_location_id = :destination_location_id,
                    distance_meters = :distance_meters,
                    walking_time_minutes = :walking_time_minutes
                WHERE route_id = :route_id
            """),
            {
                "route_id": route_id,
                "source_location_id": payload.source_location_id,
                "destination_location_id": payload.destination_location_id,
                "distance_meters": payload.distance_meters,
                "walking_time_minutes": payload.walking_time_minutes
            }
        )

        db.commit()

        return {
            "message": "Campus route updated successfully",
            "route_id": route_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to update route because of a database constraint"
        )


# =========================================================
# DELETE ROUTE - ADMIN
# =========================================================

@router.delete("/routes/{route_id}")
def delete_route(
    route_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_route(db, route_id)

    try:
        db.execute(
            text("""
                DELETE FROM campus_routes
                WHERE route_id = :route_id
            """),
            {"route_id": route_id}
        )

        db.commit()

        return {
            "message": "Campus route deleted successfully"
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to delete this campus route"
        )
