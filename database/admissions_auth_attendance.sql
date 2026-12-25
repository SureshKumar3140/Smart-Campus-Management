
-- ============================================
-- SMART CAMPUS: ADMISSIONS, USERS AND ATTENDANCE
-- ============================================

-- 1. USER ACCOUNTS
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,

    role VARCHAR(20) NOT NULL
        CHECK (role IN ('Admin', 'Student', 'Faculty')),

    student_id INTEGER UNIQUE REFERENCES students(student_id),
    faculty_id INTEGER UNIQUE REFERENCES faculty(faculty_id),

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CHECK (
        (role = 'Admin' AND student_id IS NULL AND faculty_id IS NULL)
        OR
        (role = 'Student' AND student_id IS NOT NULL AND faculty_id IS NULL)
        OR
        (role = 'Faculty' AND faculty_id IS NOT NULL AND student_id IS NULL)
    )
);


-- 2. STUDENT ADMISSION APPLICATIONS
CREATE TABLE IF NOT EXISTS student_applications (
    application_id SERIAL PRIMARY KEY,

    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50),
    email VARCHAR(100) NOT NULL,
    phone VARCHAR(15),

    gender VARCHAR(10)
        CHECK (gender IN ('Male', 'Female', 'Other')),

    department_id INTEGER NOT NULL
        REFERENCES departments(department_id),

    program_id INTEGER NOT NULL
        REFERENCES programs(program_id),

    admission_date DATE NOT NULL,
    current_semester INTEGER NOT NULL
        CHECK (current_semester > 0),

    status VARCHAR(20) NOT NULL DEFAULT 'Pending'
        CHECK (status IN ('Pending', 'Approved', 'Declined')),

    application_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    reviewed_by INTEGER REFERENCES users(user_id),
    reviewed_at TIMESTAMP,
    rejection_reason TEXT
);


-- 3. ROLL NUMBER COUNTERS
CREATE TABLE IF NOT EXISTS roll_number_counters (
    admission_year INTEGER NOT NULL,
    program_id INTEGER NOT NULL REFERENCES programs(program_id),
    last_serial INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (admission_year, program_id)
);


-- 4. AUTOMATIC ROLL NUMBER GENERATOR
CREATE OR REPLACE FUNCTION generate_student_roll_number(
    p_program_id INTEGER,
    p_admission_date DATE
)
RETURNS VARCHAR(50)
LANGUAGE plpgsql
AS $$
DECLARE
    v_year INTEGER;
    v_department_code VARCHAR(20);
    v_program_code VARCHAR(20);
    v_program_short VARCHAR(20);
    v_serial INTEGER;
BEGIN

    SELECT
        EXTRACT(YEAR FROM p_admission_date)::INTEGER,
        d.department_code,
        p.program_code
    INTO
        v_year,
        v_department_code,
        v_program_code
    FROM programs p
    JOIN departments d
        ON p.department_id = d.department_id
    WHERE p.program_id = p_program_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid program ID';
    END IF;

    -- Use the first part of the program code:
    -- BTECH-CSE becomes BTECH
    -- MTECH-CSE becomes MTECH
    v_program_short := split_part(v_program_code, '-', 1);

    -- Atomically increment the program-specific counter
    INSERT INTO roll_number_counters (
        admission_year,
        program_id,
        last_serial
    )
    VALUES (
        v_year,
        p_program_id,
        1
    )
    ON CONFLICT (admission_year, program_id)
    DO UPDATE SET
        last_serial = roll_number_counters.last_serial + 1
    RETURNING last_serial INTO v_serial;

    RETURN
        v_year || '-' ||
        v_department_code || '-' ||
        v_program_short || '-' ||
        LPAD(v_serial::TEXT, 4, '0');

END;
$$;


-- 5. STUDENT ATTENDANCE
CREATE TABLE IF NOT EXISTS attendance (
    attendance_id SERIAL PRIMARY KEY,

    student_id INTEGER NOT NULL
        REFERENCES students(student_id),

    course_id INTEGER NOT NULL
        REFERENCES courses(course_id),

    faculty_id INTEGER NOT NULL
        REFERENCES faculty(faculty_id),

    attendance_date DATE NOT NULL,

    status VARCHAR(15) NOT NULL
        CHECK (status IN ('Present', 'Absent', 'Late', 'Excused')),

    marked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (student_id, course_id, attendance_date)
);


-- 6. INDEXES
CREATE INDEX IF NOT EXISTS idx_applications_status
ON student_applications(status);

CREATE INDEX IF NOT EXISTS idx_applications_email
ON student_applications(email);

CREATE INDEX IF NOT EXISTS idx_attendance_student
ON attendance(student_id);

CREATE INDEX IF NOT EXISTS idx_attendance_course
ON attendance(course_id);

CREATE INDEX IF NOT EXISTS idx_users_role
ON users(role);


-- ============================================
-- END
-- ============================================
