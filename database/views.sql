-- ==========================================
-- SECTION 7: DATABASE VIEWS
-- ==========================================

-- 1. Student Academic Details
CREATE OR REPLACE VIEW student_details AS
SELECT
    s.student_id,
    s.registration_number,
    s.first_name,
    s.last_name,
    s.email,
    s.current_semester,
    p.program_name,
    d.department_name
FROM students s
JOIN programs p ON s.program_id = p.program_id
JOIN departments d ON p.department_id = d.department_id;


-- 2. Faculty Department Details
CREATE OR REPLACE VIEW faculty_details AS
SELECT
    f.faculty_id,
    f.employee_id,
    f.first_name,
    f.last_name,
    f.email,
    f.designation,
    d.department_name
FROM faculty f
JOIN departments d ON f.department_id = d.department_id;


-- 3. Course Details
CREATE OR REPLACE VIEW course_details AS
SELECT
    c.course_id,
    c.course_code,
    c.course_name,
    c.credits,
    c.semester,
    p.program_name,
    f.first_name AS faculty_first_name,
    f.last_name AS faculty_last_name
FROM courses c
JOIN programs p ON c.program_id = p.program_id
LEFT JOIN faculty f ON c.faculty_id = f.faculty_id;


-- 4. Timetable Details
CREATE OR REPLACE VIEW timetable_details AS
SELECT
    t.timetable_id,
    c.course_code,
    c.course_name,
    f.first_name AS faculty_first_name,
    f.last_name AS faculty_last_name,
    cl.room_number,
    b.building_name,
    t.day_of_week,
    t.start_time,
    t.end_time
FROM timetables t
JOIN courses c ON t.course_id = c.course_id
JOIN faculty f ON t.faculty_id = f.faculty_id
JOIN classrooms cl ON t.classroom_id = cl.classroom_id
JOIN buildings b ON cl.building_id = b.building_id;


-- 5. Resource Booking Details
CREATE OR REPLACE VIEW resource_booking_details AS
SELECT
    rb.booking_id,
    r.resource_name,
    rb.booking_date,
    rb.start_time,
    rb.end_time,
    rb.booking_status,
    rb.priority,
    s.registration_number,
    f.employee_id
FROM resource_bookings rb
JOIN resources r ON rb.resource_id = r.resource_id
LEFT JOIN students s ON rb.student_id = s.student_id
LEFT JOIN faculty f ON rb.faculty_id = f.faculty_id;