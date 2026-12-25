
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database.connection import engine
from app.api.dashboard import router as dashboard_router
from app.api.students import router as students_router
from app.api.applications import router as applications_router
from app.api.auth import router as auth_router
from app.api.faculty import router as faculty_router
from app.api.admin_timetable import router as admin_timetable_router
from app.api.courses import router as courses_router
from app.api.academic import router as academic_router
from app.api.examinations import router as examinations_router
from app.api.classrooms import router as classrooms_router
from app.api.buildings import router as buildings_router
from app.api import resources
from app.api import resource_bookings
from app.api import navigation
from app.api import student_examinations
from app.api import notifications
from app.api.semester_management import router as semester_management_router
from app.api.global_timetable import router as global_timetable_router
from app.api.bulk_timetable_management import router as bulk_timetable_management_router

app = FastAPI(
    title="Smart Campus Management API",
    description="Backend API for Smart Campus Management System",
    version="1.0.0"
)


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API Routers
app.include_router(dashboard_router)
app.include_router(students_router)
app.include_router(applications_router)
app.include_router(auth_router)
app.include_router(faculty_router)
app.include_router(admin_timetable_router)
app.include_router(courses_router)
app.include_router(academic_router)
app.include_router(examinations_router)
app.include_router(student_examinations.router)
app.include_router(classrooms_router)
app.include_router(buildings_router)
app.include_router(resources.router)
app.include_router(resource_bookings.router)
app.include_router(navigation.router)
app.include_router(notifications.router)
app.include_router(semester_management_router)
app.include_router(global_timetable_router)
app.include_router(bulk_timetable_management_router)



# Home Endpoint
@app.get("/")
def home():
    return {
        "message": "Smart Campus Management API is running"
    }


# Health Check
@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }


# Database Connection Check
@app.get("/db-check")
def database_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "success"
        }

    except Exception:
        return {
            "database": "disconnected",
            "status": "error"
        }