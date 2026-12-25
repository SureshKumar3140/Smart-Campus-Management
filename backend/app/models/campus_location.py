from sqlalchemy import Column, Integer, String, Text, ForeignKey
from app.database.connection import Base


class CampusLocation(Base):
    __tablename__ = "campus_locations"

    location_id = Column(Integer, primary_key=True, index=True)
    location_name = Column(String(100), nullable=False)

    building_id = Column(
        Integer,
        ForeignKey("buildings.building_id")
    )

    location_type = Column(String(40), nullable=False)
    description = Column(Text)