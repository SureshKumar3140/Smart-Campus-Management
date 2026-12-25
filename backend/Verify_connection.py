from sqlalchemy import text
from app.database.connection import engine

try:
    with engine.connect() as connection:

        result = connection.execute(
            text("SELECT COUNT(*) FROM students")
        )

        student_count = result.scalar()

        print("Database connection: SUCCESS")
        print("Total students:", student_count)

except Exception as e:
    print("Database connection: FAILED")
    print(e)