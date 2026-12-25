-- ==========================================
-- SECTION 9: SAMPLE DATA
-- ==========================================

-- 1. Departments
INSERT INTO departments
(department_name, department_code, description)
VALUES
('Computer Science and Engineering', 'CSE', 'Computer Science Department'),
('Electronics and Communication', 'ECE', 'Electronics Department'),
('Information Science', 'ISE', 'Information Science Department')
ON CONFLICT (department_code) DO NOTHING;


-- 2. Programs
INSERT INTO programs
(program_name, program_code, degree_level, duration_years, department_id)
VALUES
('B.Tech Computer Science', 'BTECH-CSE', 'UG', 4,
 (SELECT department_id FROM departments WHERE department_code = 'CSE')),
('M.Tech Computer Science', 'MTECH-CSE', 'PG', 2,
 (SELECT department_id FROM departments WHERE department_code = 'CSE')),
('B.Tech Electronics', 'BTECH-ECE', 'UG', 4,
 (SELECT department_id FROM departments WHERE department_code = 'ECE'))
ON CONFLICT (program_code) DO NOTHING;


-- 3. Faculty
INSERT INTO faculty
(employee_id, first_name, last_name, email, designation, department_id)
VALUES
('FAC001', 'Arun', 'Kumar', 'arun@campus.edu', 'Professor',
 (SELECT department_id FROM departments WHERE department_code = 'CSE')),
('FAC002', 'Priya', 'Sharma', 'priya@campus.edu', 'Assistant Professor',
 (SELECT department_id FROM departments WHERE department_code = 'ECE'))
ON CONFLICT (employee_id) DO NOTHING;


-- 4. Students
INSERT INTO students
(registration_number, first_name, last_name, email, admission_date,
 current_semester, program_id)
VALUES
('STU001', 'Rahul', 'Sharma', 'rahul@campus.edu', '2025-08-01', 3,
 (SELECT program_id FROM programs WHERE program_code = 'BTECH-CSE')),
('STU002', 'Ananya', 'Rao', 'ananya@campus.edu', '2025-08-01', 3,
 (SELECT program_id FROM programs WHERE program_code = 'BTECH-CSE')),
('STU003', 'Kiran', 'Reddy', 'kiran@campus.edu', '2026-08-01', 1,
 (SELECT program_id FROM programs WHERE program_code = 'MTECH-CSE'))
ON CONFLICT (registration_number) DO NOTHING;


-- 5. Courses
INSERT INTO courses
(course_code, course_name, credits, semester, program_id, faculty_id)
VALUES
('CSE301', 'Database Management Systems', 4, 3,
 (SELECT program_id FROM programs WHERE program_code = 'BTECH-CSE'),
 (SELECT faculty_id FROM faculty WHERE employee_id = 'FAC001')),
('CSE302', 'Data Structures and Algorithms', 4, 3,
 (SELECT program_id FROM programs WHERE program_code = 'BTECH-CSE'),
 (SELECT faculty_id FROM faculty WHERE employee_id = 'FAC001')),
('ECE301', 'Digital Electronics', 3, 3,
 (SELECT program_id FROM programs WHERE program_code = 'BTECH-ECE'),
 (SELECT faculty_id FROM faculty WHERE employee_id = 'FAC002'))
ON CONFLICT (course_code) DO NOTHING;


-- 6. Buildings
INSERT INTO buildings
(building_name, building_code, location, number_of_floors)
VALUES
('Main Academic Block', 'MAB', 'Central Campus', 5),
('Technology Block', 'TB', 'East Campus', 4)
ON CONFLICT (building_code) DO NOTHING;


-- 7. Classrooms
INSERT INTO classrooms
(room_number, building_id, room_type, capacity, floor_number)
VALUES
('101', (SELECT building_id FROM buildings WHERE building_code = 'MAB'),
 'Classroom', 60, 1),
('102', (SELECT building_id FROM buildings WHERE building_code = 'MAB'),
 'Laboratory', 40, 1),
('201', (SELECT building_id FROM buildings WHERE building_code = 'TB'),
 'Classroom', 50, 2)
ON CONFLICT (building_id, room_number) DO NOTHING;


-- 8. Course Enrollments
INSERT INTO course_enrollments
(student_id, course_id)
VALUES
((SELECT student_id FROM students WHERE registration_number = 'STU001'),
 (SELECT course_id FROM courses WHERE course_code = 'CSE301')),
((SELECT student_id FROM students WHERE registration_number = 'STU002'),
 (SELECT course_id FROM courses WHERE course_code = 'CSE301')),
((SELECT student_id FROM students WHERE registration_number = 'STU001'),
 (SELECT course_id FROM courses WHERE course_code = 'CSE302'))
ON CONFLICT (student_id, course_id) DO NOTHING;


-- 9. Timetables
INSERT INTO timetables
(course_id, classroom_id, faculty_id, day_of_week, start_time,
 end_time, academic_year, semester)
VALUES
((SELECT course_id FROM courses WHERE course_code = 'CSE301'),
 (SELECT classroom_id FROM classrooms WHERE room_number = '101'
  AND building_id = (SELECT building_id FROM buildings WHERE building_code = 'MAB')),
 (SELECT faculty_id FROM faculty WHERE employee_id = 'FAC001'),
 'Monday', '09:00', '10:00', '2026-27', 3);


-- 10. Resources
INSERT INTO resources
(resource_name, resource_type, description, building_id)
VALUES
('Projector 101', 'Equipment', 'Classroom projector',
 (SELECT building_id FROM buildings WHERE building_code = 'MAB')),
('Computer Lab 102', 'Laboratory', 'Computer laboratory',
 (SELECT building_id FROM buildings WHERE building_code = 'MAB'))
ON CONFLICT DO NOTHING;


-- 11. Campus Locations
INSERT INTO campus_locations
(location_name, building_id, location_type, description)
VALUES
('Main Entrance', NULL, 'Entrance', 'Main campus entrance'),
('Main Academic Block', (SELECT building_id FROM buildings WHERE building_code = 'MAB'),
 'Building', 'Main academic building'),
('Technology Block', (SELECT building_id FROM buildings WHERE building_code = 'TB'),
 'Building', 'Technology and laboratory building')
ON CONFLICT (location_name) DO NOTHING;


-- 12. Campus Routes
INSERT INTO campus_routes
(source_location_id, destination_location_id, distance_meters, walking_time_minutes)
VALUES
((SELECT location_id FROM campus_locations WHERE location_name = 'Main Entrance'),
 (SELECT location_id FROM campus_locations WHERE location_name = 'Main Academic Block'),
 150, 2),
((SELECT location_id FROM campus_locations WHERE location_name = 'Main Academic Block'),
 (SELECT location_id FROM campus_locations WHERE location_name = 'Technology Block'),
 250, 4),
((SELECT location_id FROM campus_locations WHERE location_name = 'Main Entrance'),
 (SELECT location_id FROM campus_locations WHERE location_name = 'Technology Block'),
 350, 5)
ON CONFLICT (source_location_id, destination_location_id) DO NOTHING;