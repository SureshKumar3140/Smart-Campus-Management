from sqlalchemy import Column, Integer, String, Time, ForeignKey
from app.database.connection import Base


class Timetable(Base):
    __tablename__ = "timetables"

    timetable_id = Column(Integer, primary_key=True, index=True)

    course_id = Column(
        Integer,
        ForeignKey("courses.course_id"),
        nullable=False
    )

    faculty_id = Column(
        Integer,
        ForeignKey("faculty.faculty_id"),
        nullable=False
    )

    classroom_id = Column(
        Integer,
        ForeignKey("classrooms.classroom_id"),
        nullable=False
    )

    day_of_week = Column(String(15), nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    academic_year = Column(String(15), nullable=False)
    semester = Column(Integer, nullable=False)