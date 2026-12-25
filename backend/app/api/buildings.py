
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import require_roles


router = APIRouter(
    prefix="/buildings",
    tags=["Building Management"]
)


# =========================================================
# SCHEMAS
# =========================================================

class BuildingCreate(BaseModel):
    building_name: str = Field(min_length=2, max_length=100)
    building_code: str = Field(min_length=2, max_length=20)
    location: str | None = Field(default=None, max_length=255)
    number_of_floors: int = Field(gt=0, le=200)


class BuildingUpdate(BuildingCreate):
    pass


# =========================================================
# HELPERS
# =========================================================

def get_building(db: Session, building_id: int):
    building = db.execute(
        text("""
            SELECT
                building_id,
                building_name,
                building_code,
                location,
                number_of_floors
            FROM buildings
            WHERE building_id = :building_id
        """),
        {"building_id": building_id}
    ).mappings().first()

    if not building:
        raise HTTPException(
            status_code=404,
            detail="Building not found"
        )

    return building


def verify_unique_building(
    db: Session,
    building_name: str,
    building_code: str,
    exclude_building_id: int | None = None
):
    existing = db.execute(
        text("""
            SELECT building_id
            FROM buildings
            WHERE (
                LOWER(TRIM(building_name)) = LOWER(TRIM(:building_name))
                OR LOWER(TRIM(building_code)) = LOWER(TRIM(:building_code))
            )
            AND (
                CAST(:exclude_id AS INTEGER) IS NULL
                OR building_id <> :exclude_id
            )
            LIMIT 1
        """),
        {
            "building_name": building_name,
            "building_code": building_code,
            "exclude_id": exclude_building_id
        }
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A building with this name or code already exists"
        )


def get_building_dependencies(db: Session, building_id: int):
    classrooms = db.execute(
        text("""
            SELECT COUNT(*)
            FROM classrooms
            WHERE building_id = :building_id
        """),
        {"building_id": building_id}
    ).scalar_one()

    locations = db.execute(
        text("""
            SELECT COUNT(*)
            FROM campus_locations
            WHERE building_id = :building_id
        """),
        {"building_id": building_id}
    ).scalar_one()

    resources = db.execute(
        text("""
            SELECT COUNT(*)
            FROM resources
            WHERE building_id = :building_id
        """),
        {"building_id": building_id}
    ).scalar_one()

    return {
        "classrooms": classrooms,
        "campus_locations": locations,
        "resources": resources,
        "total": classrooms + locations + resources
    }


# =========================================================
# GET ALL BUILDINGS
# =========================================================

@router.get("/")
def get_buildings(
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    rows = db.execute(
        text("""
            SELECT
                b.building_id,
                b.building_name,
                b.building_code,
                b.location,
                b.number_of_floors,

                (
                    SELECT COUNT(*)
                    FROM classrooms cl
                    WHERE cl.building_id = b.building_id
                ) AS total_classrooms,

                (
                    SELECT COUNT(*)
                    FROM campus_locations loc
                    WHERE loc.building_id = b.building_id
                ) AS total_locations,

                (
                    SELECT COUNT(*)
                    FROM resources r
                    WHERE r.building_id = b.building_id
                ) AS total_resources

            FROM buildings b
            ORDER BY b.building_name
        """)
    ).mappings().all()

    return {
        "total_buildings": len(rows),
        "buildings": [dict(row) for row in rows]
    }


# =========================================================
# GET BUILDING DETAILS
# =========================================================

@router.get("/{building_id}")
def get_building_details(
    building_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    building = get_building(db, building_id)
    dependencies = get_building_dependencies(db, building_id)

    classroom_list = db.execute(
        text("""
            SELECT
                classroom_id,
                room_number,
                room_type,
                capacity,
                floor_number
            FROM classrooms
            WHERE building_id = :building_id
            ORDER BY floor_number, room_number
        """),
        {"building_id": building_id}
    ).mappings().all()

    return {
        "building": dict(building),
        "dependencies": dependencies,
        "classrooms": [dict(row) for row in classroom_list]
    }


# =========================================================
# CREATE BUILDING
# =========================================================

@router.post("/")
def create_building(
    payload: BuildingCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    building_name = payload.building_name.strip()
    building_code = payload.building_code.strip().upper()

    verify_unique_building(
        db,
        building_name,
        building_code
    )

    try:
        result = db.execute(
            text("""
                INSERT INTO buildings (
                    building_name,
                    building_code,
                    location,
                    number_of_floors
                )
                VALUES (
                    :building_name,
                    :building_code,
                    :location,
                    :number_of_floors
                )
                RETURNING building_id
            """),
            {
                "building_name": building_name,
                "building_code": building_code,
                "location": (
                    payload.location.strip()
                    if payload.location and payload.location.strip()
                    else None
                ),
                "number_of_floors": payload.number_of_floors
            }
        )

        building_id = result.scalar_one()
        db.commit()

        return {
            "message": "Building created successfully",
            "building_id": building_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to create building because of a database constraint"
        )


# =========================================================
# UPDATE BUILDING
# =========================================================

@router.put("/{building_id}")
def update_building(
    building_id: int,
    payload: BuildingUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_building(db, building_id)

    building_name = payload.building_name.strip()
    building_code = payload.building_code.strip().upper()

    verify_unique_building(
        db,
        building_name,
        building_code,
        exclude_building_id=building_id
    )

    # Do not allow reducing the floor count below the
    # highest floor currently occupied by a classroom.
    highest_floor = db.execute(
        text("""
            SELECT MAX(floor_number)
            FROM classrooms
            WHERE building_id = :building_id
        """),
        {"building_id": building_id}
    ).scalar_one()

    if (
        highest_floor is not None
        and highest_floor >= payload.number_of_floors
    ):
        raise HTTPException(
            status_code=409,
            detail=(
                f"Cannot reduce the building to "
                f"{payload.number_of_floors} floors because classrooms "
                f"exist on floor {highest_floor}."
            )
        )

    try:
        db.execute(
            text("""
                UPDATE buildings
                SET
                    building_name = :building_name,
                    building_code = :building_code,
                    location = :location,
                    number_of_floors = :number_of_floors
                WHERE building_id = :building_id
            """),
            {
                "building_id": building_id,
                "building_name": building_name,
                "building_code": building_code,
                "location": (
                    payload.location.strip()
                    if payload.location and payload.location.strip()
                    else None
                ),
                "number_of_floors": payload.number_of_floors
            }
        )

        db.commit()

        return {
            "message": "Building updated successfully",
            "building_id": building_id
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Unable to update building because of a database constraint"
        )


# =========================================================
# DELETE BUILDING
# =========================================================

@router.delete("/{building_id}")
def delete_building(
    building_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("Admin"))
):
    get_building(db, building_id)

    dependencies = get_building_dependencies(db, building_id)

    if dependencies["total"] > 0:
        raise HTTPException(
            status_code=409,
            detail=(
                "Cannot delete this building because it has dependent records: "
                f"{dependencies['classrooms']} classroom(s), "
                f"{dependencies['campus_locations']} campus location(s), "
                f"{dependencies['resources']} resource(s). "
                "Remove or reassign these records first."
            )
        )

    try:
        db.execute(
            text("""
                DELETE FROM buildings
                WHERE building_id = :building_id
            """),
            {"building_id": building_id}
        )

        db.commit()

        return {
            "message": "Building deleted successfully"
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This building is referenced by another database record and cannot be deleted"
        )
