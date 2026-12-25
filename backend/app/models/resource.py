from sqlalchemy import Column, Integer, String, Text, ForeignKey
from app.database.connection import Base


class Resource(Base):
    __tablename__ = "resources"

    resource_id = Column(Integer, primary_key=True, index=True)
    resource_name = Column(String(100), nullable=False)
    resource_type = Column(String(50), nullable=False)
    description = Column(Text)

    building_id = Column(
        Integer,
        ForeignKey("buildings.building_id")
    )

    availability_status = Column(String(20))