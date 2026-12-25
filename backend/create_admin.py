
from getpass import getpass

from sqlalchemy import text

from app.database.connection import SessionLocal
from app.core.security import hash_password


def create_admin():
    db = SessionLocal()

    try:
        existing_admin = db.execute(
            text("""
                SELECT user_id
                FROM users
                WHERE role = 'Admin'
                LIMIT 1
            """)
        ).first()

        if existing_admin:
            print("An Admin account already exists.")
            return

        email = input("Enter Admin email: ").strip().lower()
        password = getpass("Enter Admin password: ")
        confirm_password = getpass("Confirm Admin password: ")

        if not email or "@" not in email:
            print("Please enter a valid email address.")
            return

        if len(password) < 8:
            print("Password must contain at least 8 characters.")
            return

        if password != confirm_password:
            print("Passwords do not match.")
            return

        hashed_password = hash_password(password)

        db.execute(
            text("""
                INSERT INTO users (
                    email,
                    password_hash,
                    role,
                    student_id,
                    faculty_id,
                    is_active
                )
                VALUES (
                    :email,
                    :password_hash,
                    'Admin',
                    NULL,
                    NULL,
                    TRUE
                )
            """),
            {
                "email": email,
                "password_hash": hashed_password
            }
        )

        db.commit()
        print("\nAdmin account created successfully.")

    except Exception as error:
        db.rollback()
        print(f"Error creating Admin account: {error}")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
