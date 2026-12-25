-- ==========================================
-- SECTION 6: DATABASE INDEXES
-- ==========================================

-- Student indexes
CREATE INDEX IF NOT EXISTS idx_students_program
ON students(program_id);

CREATE INDEX IF NOT EXISTS idx_students_registration
ON students(registration_number);

-- Faculty indexes
CREATE INDEX IF NOT EXISTS idx_faculty_department
ON faculty(department_id);

-- Course indexes
CREATE INDEX IF NOT EXISTS idx_courses_program
ON courses(program_id);

CREATE INDEX IF NOT EXISTS idx_courses_faculty
ON courses(faculty_id);

-- Timetable indexes
CREATE INDEX IF NOT EXISTS idx_timetable_course
ON timetables(course_id);

CREATE INDEX IF NOT EXISTS idx_timetable_classroom
ON timetables(classroom_id);

CREATE INDEX IF NOT EXISTS idx_timetable_faculty
ON timetables(faculty_id);

CREATE INDEX IF NOT EXISTS idx_timetable_day
ON timetables(day_of_week);

-- Examination indexes
CREATE INDEX IF NOT EXISTS idx_exam_schedule_date
ON exam_schedules(exam_date);

CREATE INDEX IF NOT EXISTS idx_exam_schedule_course
ON exam_schedules(course_id);

-- Resource booking indexes
CREATE INDEX IF NOT EXISTS idx_booking_resource
ON resource_bookings(resource_id);

CREATE INDEX IF NOT EXISTS idx_booking_date
ON resource_bookings(booking_date);

CREATE INDEX IF NOT EXISTS idx_booking_status
ON resource_bookings(booking_status);

-- Campus navigation indexes
CREATE INDEX IF NOT EXISTS idx_route_source
ON campus_routes(source_location_id);

CREATE INDEX IF NOT EXISTS idx_route_destination
ON campus_routes(destination_location_id);