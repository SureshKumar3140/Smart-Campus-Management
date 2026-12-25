from sqlalchemy import Column, Integer, String, ForeignKey
from app.database.connection import Base


class Faculty(Base):
    __tablename__ = "faculty"

    faculty_id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(String(30), nullable=False, unique=True)
    first_name = Column(String(50), nullable=False)
    last_name = Column(String(50))
    email = Column(String(100), nullable=False, unique=True)
    phone = Column(String(15))
    designation = Column(String(50), nullable=False)

    department_id = Column(
        Integer,
        ForeignKey("departments.department_id"),
        nullable=False
    )