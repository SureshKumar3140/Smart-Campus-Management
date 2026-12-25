from sqlalchemy import Column, Integer, String, Date, ForeignKey
from app.database.connection import Base


class CourseEnrollment(Base):
    __tablename__ = "course_enrollments"

    enrollment_id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.student_id"),
        nullable=False
    )

    course_id = Column(
        Integer,
        ForeignKey("courses.course_id"),
        nullable=False
    )

    enrollment_date = Column(Date)
    status = Column(String(20))