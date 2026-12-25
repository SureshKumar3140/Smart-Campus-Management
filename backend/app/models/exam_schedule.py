from sqlalchemy import Column, Integer, Date, Time, ForeignKey
from app.database.connection import Base


class ExamSchedule(Base):
    __tablename__ = "exam_schedules"

    exam_schedule_id = Column(Integer, primary_key=True, index=True)

    examination_id = Column(
        Integer,
        ForeignKey("examinations.examination_id"),
        nullable=False
    )

    course_id = Column(
        Integer,
        ForeignKey("courses.course_id"),
        nullable=False
    )

    classroom_id = Column(
        Integer,
        ForeignKey("classrooms.classroom_id"),
        nullable=False
    )

    exam_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)