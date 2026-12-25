
from sqlalchemy import text

from app.database.connection import SessionLocal
from app.core.security import hash_password

db = SessionLocal()

try:
    password = input("Enter a common temporary password: ")

    if len(password) < 8:
        raise ValueError("Password must contain at least 8 characters.")

    students = db.execute(
        text("""
            SELECT student_id, email
            FROM students
            ORDER BY student_id
        """)
    ).mappings().all()

    created = 0
    skipped = 0

    for student in students:

        existing = db.execute(
            text("""
                SELECT user_id
                FROM users
                WHERE email = :email
            """),
            {"email": student["email"]}
        ).first()

        if existing:
            skipped += 1
            print(f"Skipped: {student['email']}")
            continue

        db.execute(
            text("""
                INSERT INTO users (
                    email,
                    password_hash,
                    role,
                    student_id,
                    is_active
                )
                VALUES (
                    :email,
                    :password_hash,
                    'Student',
                    :student_id,
                    TRUE
                )
            """),
            {
                "email": student["email"],
                "password_hash": hash_password(password),
                "student_id": student["student_id"]
            }
        )

        created += 1
        print(f"Created: {student['email']}")

    db.commit()

    print("\nAccount creation completed.")
    print("Created:", created)
    print("Skipped:", skipped)

except Exception as error:
    db.rollback()
    print("Error:", error)

finally:
    db.close()
