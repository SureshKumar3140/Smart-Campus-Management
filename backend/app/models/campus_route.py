from sqlalchemy import (
    Column, Integer, Numeric, ForeignKey,
    CheckConstraint, UniqueConstraint
)
from app.database.connection import Base


class CampusRoute(Base):
    __tablename__ = "campus_routes"

    route_id = Column(Integer, primary_key=True, index=True)

    source_location_id = Column(
        Integer,
        ForeignKey("campus_locations.location_id"),
        nullable=False
    )

    destination_location_id = Column(
        Integer,
        ForeignKey("campus_locations.location_id"),
        nullable=False
    )

    distance_meters = Column(Numeric(8, 2), nullable=False)
    walking_time_minutes = Column(Integer)

    __table_args__ = (
        UniqueConstraint(
            "source_location_id",
            "destination_location_id",
            name="uq_campus_route"
        ),
        CheckConstraint(
            "source_location_id <> destination_location_id",
            name="chk_different_locations"
        ),
        CheckConstraint(
            "distance_meters > 0",
            name="chk_route_distance"
        ),
        CheckConstraint(
            "walking_time_minutes IS NULL OR walking_time_minutes > 0",
            name="chk_walking_time"
        ),
    )