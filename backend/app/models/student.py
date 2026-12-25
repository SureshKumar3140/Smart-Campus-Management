from sqlalchemy import Column, Integer, String, Date, ForeignKey
from app.database.connection import Base


class Student(Base):
    __tablename__ = "students"

    student_id = Column(Integer, primary_key=True, index=True)
    registration_number = Column(String(30), nullable=False, unique=True)
    first_name = Column(String(50), nullable=False)
    last_name = Column(String(50))
    email = Column(String(100), nullable=False, unique=True)
    phone = Column(String(15))
    gender = Column(String(10))
    admission_date = Column(Date, nullable=False)
    current_semester = Column(Integer, nullable=False)

    program_id = Column(
        Integer,
        ForeignKey("programs.program_id"),
        nullable=False
    )