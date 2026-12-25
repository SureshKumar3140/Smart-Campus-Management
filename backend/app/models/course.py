from sqlalchemy import Column, Integer, String, ForeignKey
from app.database.connection import Base


class Course(Base):
    __tablename__ = "courses"

    course_id = Column(Integer, primary_key=True, index=True)
    course_code = Column(String(20), nullable=False, unique=True)
    course_name = Column(String(100), nullable=False)
    credits = Column(Integer, nullable=False)
    semester = Column(Integer, nullable=False)

    program_id = Column(
        Integer,
        ForeignKey("programs.program_id"),
        nullable=False
    )

    faculty_id = Column(
        Integer,
        ForeignKey("faculty.faculty_id")
    )