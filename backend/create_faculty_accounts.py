
import secrets
import string

from sqlalchemy import text

from app.database.connection import SessionLocal
from app.core.security import hash_password


def generate_password():
    chars = string.ascii_letters + string.digits + "!@#$%&*"
    return "".join(secrets.choice(chars) for _ in range(14))


def create_faculty_accounts():
    db = SessionLocal()

    try:
        faculty_list = db.execute(text("""
            SELECT
                f.faculty_id,
                f.employee_id,
                f.first_name,
                f.last_name,
                f.email
            FROM faculty f
            ORDER BY f.faculty_id
        """)).mappings().all()

        created = 0
        skipped = 0

        for faculty in faculty_list:
            existing = db.execute(text("""
                SELECT user_id
                FROM users
                WHERE email = :email
                   OR faculty_id = :faculty_id
            """), {
                "email": faculty["email"],
                "faculty_id": faculty["faculty_id"]
            }).first()

            if existing:
                print(f"SKIPPED: {faculty['employee_id']} - account already exists")
                skipped += 1
                continue

            password = generate_password()
            password_hash = hash_password(password)

            db.execute(text("""
                INSERT INTO users (
                    email,
                    password_hash,
                    role,
                    faculty_id,
                    is_active,
                    must_change_password
                )
                VALUES (
                    :email,
                    :password_hash,
                    'Faculty',
                    :faculty_id,
                    TRUE,
                    TRUE
                )
            """), {
                "email": faculty["email"],
                "password_hash": password_hash,
                "faculty_id": faculty["faculty_id"]
            })

            print(
                f"CREATED: {faculty['employee_id']} | "
                f"{faculty['first_name']} {faculty['last_name']} | "
                f"{faculty['email']} | Temporary password: {password}"
            )

            created += 1

        db.commit()

        print("\nFaculty account creation completed.")
        print(f"Created: {created}")
        print(f"Skipped: {skipped}")

    except Exception as e:
        db.rollback()
        print("ERROR:", str(e))

    finally:
        db.close()


if __name__ == "__main__":
    create_faculty_accounts()
