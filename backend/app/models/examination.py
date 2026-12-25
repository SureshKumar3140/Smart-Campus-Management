from sqlalchemy import Column, Integer, String, Date
from app.database.connection import Base


class Examination(Base):
    __tablename__ = "examinations"

    examination_id = Column(Integer, primary_key=True, index=True)
    examination_name = Column(String(100), nullable=False)
    examination_type = Column(String(30), nullable=False)
    academic_year = Column(String(15), nullable=False)
    semester = Column(Integer, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)