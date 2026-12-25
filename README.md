# Smart Campus Management System

A full-stack web application designed to integrate academic and administrative activities within an educational institution. The system provides role-based access for administrators, students and faculty members.

## Project Overview

The Smart Campus Management System provides a centralised platform for managing campus operations, including student records, admissions, academic activities, timetables, examinations, attendance and campus resources.

The project combines Database Management Systems (DBMS) and Data Structures and Algorithms (DSA) to solve practical campus management problems.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, Pydantic |
| ORM | SQLAlchemy |
| Database | PostgreSQL |
| Authentication | JWT, Argon2 |

## Main Features

- **User Management:** Role-based access for administrators, students and faculty.
- **Admission Management:** Application submission and administrative review.
- **Academic Management:** Departments, programmes, courses and enrolments.
- **Timetable Management:** Class scheduling with faculty, batch and classroom conflict checking.
- **Attendance Management:** Faculty attendance recording and student attendance access.
- **Examination Management:** Examination creation, scheduling and classroom allocation.
- **Resource Management:** Campus resource registration and booking.
- **Campus Wayfinding:** Navigation between registered campus locations.

## Data Structures and Algorithms

The project implements the following algorithmic concepts:

| Concept | Application |
|---|---|
| Linear Search | Student record searching |
| Hash Table | Student record lookup |
| Merge Sort | Student record sorting |
| Min-Heap Priority Queue | Admission application processing |
| Graph Representation | Examination conflict modelling |
| Graph Colouring | Examination slot allocation |
| DSATUR Heuristic | Examination scheduling |
| Backtracking | Timetable generation |

## Project Structure

```text
smart-campus-management/
│
├── backend/
│   ├── app/
│   │   ├── algorithms/
│   │   ├── api/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── services/
│   └── requirements.txt
│
├── database/
│   ├── schema.sql
│   ├── sample_data.sql
│   ├── indexes.sql
│   ├── triggers.sql
│   └── views.sql
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

**1. Clone the repository**

```bash
git clone https://github.com/YOUR_USERNAME/smart-campus-management-system.git
cd smart-campus-management-system
```

**2. Backend setup**

```bash
cd backend

python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the database connection and other required environment variables in a local `.env` file.

Start the backend:

```bash
uvicorn app.main:app --reload
```

**3. Frontend setup**

Open another terminal:

```bash
cd frontend

npm install
npm run dev
```

**4. Database setup**

Install PostgreSQL and create a database named `smart_campus`. Execute the required SQL scripts from the `database/` directory in the appropriate dependency order.

## Project Purpose

This project demonstrates the practical integration of DBMS concepts, algorithm design and full-stack web development to address academic and administrative challenges in an educational institution.

---

# Smart Campus Management System

A full-stack web application designed to integrate academic and administrative activities within an educational institution. The system provides role-based access for administrators, students and faculty members.

## Project Overview

The Smart Campus Management System provides a centralised platform for managing campus operations, including student records, admissions, academic activities, timetables, examinations, attendance and campus resources.

The project combines Database Management Systems (DBMS) and Data Structures and Algorithms (DSA) to solve practical campus management problems.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite, Tailwind CSS |
| Backend | Python, FastAPI, Pydantic |
| ORM | SQLAlchemy |
| Database | PostgreSQL |
| Authentication | JWT, Argon2 |

## Main Features

- **User Management:** Role-based access for administrators, students and faculty.
- **Admission Management:** Application submission and administrative review.
- **Academic Management:** Departments, programmes, courses and enrolments.
- **Timetable Management:** Class scheduling with faculty, batch and classroom conflict checking.
- **Attendance Management:** Faculty attendance recording and student attendance access.
- **Examination Management:** Examination creation, scheduling and classroom allocation.
- **Resource Management:** Campus resource registration and booking.
- **Campus Wayfinding:** Navigation between registered campus locations.

## Data Structures and Algorithms

The project implements the following algorithmic concepts:

| Concept | Application |
|---|---|
| Linear Search | Student record searching |
| Hash Table | Student record lookup |
| Merge Sort | Student record sorting |
| Min-Heap Priority Queue | Admission application processing |
| Graph Representation | Examination conflict modelling |
| Graph Colouring | Examination slot allocation |
| DSATUR Heuristic | Examination scheduling |
| Backtracking | Timetable generation |

## Project Structure

```text
smart-campus-management/
│
├── backend/
│   ├── app/
│   │   ├── algorithms/
│   │   ├── api/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   └── services/
│   └── requirements.txt
│
├── database/
│   ├── schema.sql
│   ├── sample_data.sql
│   ├── indexes.sql
│   ├── triggers.sql
│   └── views.sql
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
│   └── package.json
│
├── .gitignore
└── README.md
```

## Installation and Setup

**1. Clone the repository**

```bash
git clone https://github.com/YOUR_USERNAME/smart-campus-management-system.git
cd smart-campus-management-system
```

**2. Backend setup**

```bash
cd backend

python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the database connection and other required environment variables in a local `.env` file.

Start the backend:

```bash
uvicorn app.main:app --reload
```

**3. Frontend setup**

Open another terminal:

```bash
cd frontend

npm install
npm run dev
```

**4. Database setup**

Install PostgreSQL and create a database named `smart_campus`. Execute the required SQL scripts from the `database/` directory in the appropriate dependency order.

## Project Purpose

This project demonstrates the practical integration of DBMS concepts, algorithm design and full-stack web development to address academic and administrative challenges in an educational institution.

---

**Developed as an academic project focusing on Database Management Systems and Data Structures and Algorithms.**