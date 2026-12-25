
-- ==========================================
-- SMART CAMPUS MANAGEMENT SYSTEM
-- SECTION 1: ACADEMIC STRUCTURE
-- ==========================================

-- 1. Departments
CREATE TABLE IF NOT EXISTS departments (
    department_id SERIAL PRIMARY KEY,
    department_name VARCHAR(100) NOT NULL UNIQUE,
    department_code VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Programs
CREATE TABLE IF NOT EXISTS programs (
    program_id SERIAL PRIMARY KEY,
    program_name VARCHAR(100) NOT NULL,
    program_code VARCHAR(20) NOT NULL UNIQUE,
    degree_level VARCHAR(30) NOT NULL,
    duration_years INTEGER NOT NULL,
    department_id INTEGER NOT NULL,

    CONSTRAINT fk_program_department
        FOREIGN KEY (department_id)
        REFERENCES departments(department_id),

    CONSTRAINT chk_degree_level
        CHECK (degree_level IN ('UG', 'PG', 'PhD')),

    CONSTRAINT chk_program_duration
        CHECK (duration_years > 0)
);

-- ==========================================
-- SECTION 2: STUDENT, FACULTY AND COURSES
-- ==========================================

-- 3. Students
CREATE TABLE IF NOT EXISTS students (
    student_id SERIAL PRIMARY KEY,
    registration_number VARCHAR(30) NOT NULL UNIQUE,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50),
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(15),
    gender VARCHAR(10),
    admission_date DATE NOT NULL,
    current_semester INTEGER NOT NULL,
    program_id INTEGER NOT NULL,

    CONSTRAINT fk_student_program
        FOREIGN KEY (program_id)
        REFERENCES programs(program_id),

    CONSTRAINT chk_student_gender
        CHECK (gender IN ('Male', 'Female', 'Other')
        OR gender IS NULL),

    CONSTRAINT chk_student_semester
        CHECK (current_semester > 0)
);

-- 4. Faculty
CREATE TABLE IF NOT EXISTS faculty (
    faculty_id SERIAL PRIMARY KEY,
    employee_id VARCHAR(30) NOT NULL UNIQUE,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50),
    email VARCHAR(100) NOT NULL UNIQUE,
    phone VARCHAR(15),
    designation VARCHAR(50) NOT NULL,
    department_id INTEGER NOT NULL,

    CONSTRAINT fk_faculty_department
        FOREIGN KEY (department_id)
        REFERENCES departments(department_id)
);

-- 5. Courses
CREATE TABLE IF NOT EXISTS courses (
    course_id SERIAL PRIMARY KEY,
    course_code VARCHAR(20) NOT NULL UNIQUE,
    course_name VARCHAR(100) NOT NULL,
    credits INTEGER NOT NULL,
    semester INTEGER NOT NULL,
    program_id INTEGER NOT NULL,
    faculty_id INTEGER,

    CONSTRAINT fk_course_program
        FOREIGN KEY (program_id)
        REFERENCES programs(program_id),

    CONSTRAINT fk_course_faculty
        FOREIGN KEY (faculty_id)
        REFERENCES faculty(faculty_id),

    CONSTRAINT chk_course_credits
        CHECK (credits > 0),

    CONSTRAINT chk_course_semester
        CHECK (semester > 0)
);

-- ==========================================
-- SECTION 3: CAMPUS INFRASTRUCTURE
-- AND TIMETABLE MANAGEMENT
-- ==========================================

-- 6. Buildings
CREATE TABLE IF NOT EXISTS buildings (
    building_id SERIAL PRIMARY KEY,
    building_name VARCHAR(100) NOT NULL UNIQUE,
    building_code VARCHAR(20) NOT NULL UNIQUE,
    location TEXT,
    number_of_floors INTEGER NOT NULL,

    CONSTRAINT chk_building_floors
        CHECK (number_of_floors > 0)
);

-- 7. Classrooms
CREATE TABLE IF NOT EXISTS classrooms (
    classroom_id SERIAL PRIMARY KEY,
    room_number VARCHAR(20) NOT NULL,
    building_id INTEGER NOT NULL,
    room_type VARCHAR(30) NOT NULL,
    capacity INTEGER NOT NULL,
    floor_number INTEGER NOT NULL,

    CONSTRAINT fk_classroom_building
        FOREIGN KEY (building_id)
        REFERENCES buildings(building_id),

    CONSTRAINT uq_building_room
        UNIQUE (building_id, room_number),

    CONSTRAINT chk_room_capacity
        CHECK (capacity > 0),

    CONSTRAINT chk_room_type
        CHECK (room_type IN ('Classroom', 'Laboratory', 'Seminar Hall')),

    CONSTRAINT chk_floor_number
        CHECK (floor_number >= 0)
);

-- 8. Timetables
CREATE TABLE IF NOT EXISTS timetables (
    timetable_id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL,
    classroom_id INTEGER NOT NULL,
    faculty_id INTEGER NOT NULL,
    day_of_week VARCHAR(15) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    academic_year VARCHAR(15) NOT NULL,
    semester INTEGER NOT NULL,

    CONSTRAINT fk_timetable_course
        FOREIGN KEY (course_id)
        REFERENCES courses(course_id),

    CONSTRAINT fk_timetable_classroom
        FOREIGN KEY (classroom_id)
        REFERENCES classrooms(classroom_id),

    CONSTRAINT fk_timetable_faculty
        FOREIGN KEY (faculty_id)
        REFERENCES faculty(faculty_id),

    CONSTRAINT chk_timetable_day
        CHECK (day_of_week IN (
            'Monday', 'Tuesday', 'Wednesday',
            'Thursday', 'Friday', 'Saturday'
        )),

    CONSTRAINT chk_timetable_time
        CHECK (end_time > start_time),

    CONSTRAINT chk_timetable_semester
        CHECK (semester > 0)
);

-- 9. Course Enrollments
CREATE TABLE IF NOT EXISTS course_enrollments (
    enrollment_id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    enrollment_date DATE DEFAULT CURRENT_DATE,
    status VARCHAR(20) DEFAULT 'Enrolled',

    CONSTRAINT fk_enrollment_student
        FOREIGN KEY (student_id)
        REFERENCES students(student_id),

    CONSTRAINT fk_enrollment_course
        FOREIGN KEY (course_id)
        REFERENCES courses(course_id),

    CONSTRAINT uq_student_course
        UNIQUE (student_id, course_id),

    CONSTRAINT chk_enrollment_status
        CHECK (status IN ('Enrolled', 'Completed', 'Dropped'))
);
-- ==========================================
-- SECTION 4: EXAMINATION MANAGEMENT
-- AND RESOURCE MANAGEMENT
-- ==========================================

-- 10. Examinations
CREATE TABLE IF NOT EXISTS examinations (
    examination_id SERIAL PRIMARY KEY,
    examination_name VARCHAR(100) NOT NULL,
    examination_type VARCHAR(30) NOT NULL,
    academic_year VARCHAR(15) NOT NULL,
    semester INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,

    CONSTRAINT chk_exam_type
        CHECK (examination_type IN (
            'Internal', 'Midterm', 'End Semester', 'Practical'
        )),

    CONSTRAINT chk_exam_dates
        CHECK (end_date >= start_date),

    CONSTRAINT chk_exam_semester
        CHECK (semester > 0)
);

-- 11. Examination Schedules
CREATE TABLE IF NOT EXISTS exam_schedules (
    exam_schedule_id SERIAL PRIMARY KEY,
    examination_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    classroom_id INTEGER NOT NULL,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    CONSTRAINT fk_schedule_examination
        FOREIGN KEY (examination_id)
        REFERENCES examinations(examination_id),

    CONSTRAINT fk_schedule_course
        FOREIGN KEY (course_id)
        REFERENCES courses(course_id),

    CONSTRAINT fk_schedule_classroom
        FOREIGN KEY (classroom_id)
        REFERENCES classrooms(classroom_id),

    CONSTRAINT chk_exam_time
        CHECK (end_time > start_time),

    CONSTRAINT uq_exam_course
        UNIQUE (examination_id, course_id)
);

-- 12. Campus Resources
CREATE TABLE IF NOT EXISTS resources (
    resource_id SERIAL PRIMARY KEY,
    resource_name VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    description TEXT,
    building_id INTEGER,
    availability_status VARCHAR(20) DEFAULT 'Available',

    CONSTRAINT fk_resource_building
        FOREIGN KEY (building_id)
        REFERENCES buildings(building_id),

    CONSTRAINT chk_resource_status
        CHECK (availability_status IN (
            'Available', 'Unavailable', 'Maintenance'
        ))
);

-- 13. Resource Bookings
CREATE TABLE IF NOT EXISTS resource_bookings (
    booking_id SERIAL PRIMARY KEY,
    resource_id INTEGER NOT NULL,
    student_id INTEGER,
    faculty_id INTEGER,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    priority INTEGER DEFAULT 3,
    booking_status VARCHAR(20) DEFAULT 'Pending',

    CONSTRAINT fk_booking_resource
        FOREIGN KEY (resource_id)
        REFERENCES resources(resource_id),

    CONSTRAINT fk_booking_student
        FOREIGN KEY (student_id)
        REFERENCES students(student_id),

    CONSTRAINT fk_booking_faculty
        FOREIGN KEY (faculty_id)
        REFERENCES faculty(faculty_id),

    CONSTRAINT chk_booking_time
        CHECK (end_time > start_time),

    CONSTRAINT chk_booking_priority
        CHECK (priority BETWEEN 1 AND 5),

    CONSTRAINT chk_booking_status
        CHECK (booking_status IN (
            'Pending', 'Approved', 'Rejected', 'Cancelled'
        )),

    CONSTRAINT chk_booking_user
        CHECK (
            (student_id IS NOT NULL AND faculty_id IS NULL)
            OR
            (student_id IS NULL AND faculty_id IS NOT NULL)
        )
);
-- ==========================================
-- SECTION 5: CAMPUS NAVIGATION
-- ==========================================

-- 14. Campus Locations
CREATE TABLE IF NOT EXISTS campus_locations (
    location_id SERIAL PRIMARY KEY,
    location_name VARCHAR(100) NOT NULL UNIQUE,
    building_id INTEGER,
    location_type VARCHAR(40) NOT NULL,
    description TEXT,

    CONSTRAINT fk_location_building
        FOREIGN KEY (building_id)
        REFERENCES buildings(building_id)
);

-- 15. Campus Routes
CREATE TABLE IF NOT EXISTS campus_routes (
    route_id SERIAL PRIMARY KEY,
    source_location_id INTEGER NOT NULL,
    destination_location_id INTEGER NOT NULL,
    distance_meters DECIMAL(8,2) NOT NULL,
    walking_time_minutes INTEGER,

    CONSTRAINT fk_route_source
        FOREIGN KEY (source_location_id)
        REFERENCES campus_locations(location_id),

    CONSTRAINT fk_route_destination
        FOREIGN KEY (destination_location_id)
        REFERENCES campus_locations(location_id),

    CONSTRAINT chk_route_distance
        CHECK (distance_meters > 0),

    CONSTRAINT chk_walking_time
        CHECK (walking_time_minutes IS NULL OR walking_time_minutes > 0),

    CONSTRAINT chk_different_locations
        CHECK (source_location_id <> destination_location_id),

    CONSTRAINT uq_campus_route
        UNIQUE (source_location_id, destination_location_id)
);