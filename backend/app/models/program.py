from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy import CheckConstraint, DateTime
from sqlalchemy.sql import func
from app.database.connection import Base


class Program(Base):
    __tablename__ = "programs"

    program_id = Column(Integer, primary_key=True, index=True)
    program_name = Column(String(100), nullable=False)
    program_code = Column(String(20), nullable=False, unique=True)
    degree_level = Column(String(20), nullable=False)
    duration_years = Column(Integer, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.department_id"))

    updated_at = Column(DateTime, server_default=func.now())

    __table_args__ = (
        CheckConstraint(
            "duration_years > 0",
            name="chk_program_duration"
        ),
    )