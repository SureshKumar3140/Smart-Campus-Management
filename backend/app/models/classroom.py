from sqlalchemy import Column, Integer, String, ForeignKey
from app.database.connection import Base


class Classroom(Base):
    __tablename__ = "classrooms"

    classroom_id = Column(Integer, primary_key=True, index=True)
    room_number = Column(String(20), nullable=False)
    room_type = Column(String(30), nullable=False)
    capacity = Column(Integer, nullable=False)
    floor_number = Column(Integer, nullable=False)

    building_id = Column(
        Integer,
        ForeignKey("buildings.building_id"),
        nullable=False
    )