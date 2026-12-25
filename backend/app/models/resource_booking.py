from sqlalchemy import Column, Integer, String, Date, Time, ForeignKey
from app.database.connection import Base


class ResourceBooking(Base):
    __tablename__ = "resource_bookings"

    booking_id = Column(Integer, primary_key=True, index=True)

    resource_id = Column(
        Integer,
        ForeignKey("resources.resource_id"),
        nullable=False
    )

    student_id = Column(
        Integer,
        ForeignKey("students.student_id")
    )

    faculty_id = Column(
        Integer,
        ForeignKey("faculty.faculty_id")
    )

    booking_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    priority = Column(Integer)
    booking_status = Column(String(20))