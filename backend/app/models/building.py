from sqlalchemy import Column, Integer, String, Text
from app.database.connection import Base


class Building(Base):
    __tablename__ = "buildings"

    building_id = Column(Integer, primary_key=True, index=True)
    building_name = Column(String(100), nullable=False)
    building_code = Column(String(20), nullable=False, unique=True)
    location = Column(Text)
    number_of_floors = Column(Integer, nullable=False)