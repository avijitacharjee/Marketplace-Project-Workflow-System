# Marketplace Project Workflow System — Backend

## System Overview

A role-based project marketplace API where **Buyers** create projects and **Problem Solvers** execute them, managed by **Admins**.

### Role Hierarchy

| Role           | Capabilities                                                                 |
|----------------|-----------------------------------------------------------------------------|
| **Admin**      | Assign roles to users, view all users and projects                          |
| **Buyer**      | Create projects, review solver requests, assign solvers, review submissions  |
| **Solver**     | Create profile, browse projects, request work, create tasks, submit work     |

### Project Lifecycle

```
OPEN → ASSIGNED → IN_PROGRESS → COMPLETED
```

1. Buyer creates a project (`OPEN`)
2. Solvers submit requests to work on it
3. Buyer accepts one solver → project becomes `ASSIGNED`, all other requests rejected
4. Solver creates first task → project becomes `IN_PROGRESS`
5. Solver submits ZIP files per task
6. Buyer reviews: accept → task `COMPLETED`, reject → task `REJECTED` (solver can resubmit)
7. All tasks completed → project auto-transitions to `COMPLETED`

### Task Status Transitions

```
TODO → IN_PROGRESS → SUBMITTED → COMPLETED
                  ↘              ↗
                   REJECTED ────┘ (resubmit)
```

## Tech Stack

- **Framework**: FastAPI (async)
- **Database**: MySQL with SQLAlchemy 2.0 (async)
- **Auth**: JWT (python-jose) + bcrypt
- **Migrations**: Alembic
- **Validation**: Pydantic v2

## Project Structure

```
backend/
├── app/
│   ├── main.py              # Application entry point, lifespan, CORS
│   ├── config.py             # Settings from environment variables
│   ├── database.py           # Async SQLAlchemy engine & session
│   ├── models/               # SQLAlchemy ORM models
│   │   ├── enums.py          # Shared enumerations
│   │   ├── user.py
│   │   ├── project.py
│   │   ├── request.py
│   │   ├── task.py
│   │   └── submission.py
│   ├── schemas/              # Pydantic request/response schemas
│   ├── routers/              # API route handlers
│   ├── services/             # Business logic layer
│   ├── dependencies/         # FastAPI dependency injection
│   │   └── auth.py           # JWT extraction, role-based guards
│   └── utils/                # Helpers (security, file handling)
├── alembic/                  # Database migration scripts
├── uploads/                  # Uploaded ZIP files (gitignored)
├── requirements.txt
├── alembic.ini
└── .env
```

## Setup Instructions

### Prerequisites

- Python 3.11+
- MySQL 8.0+

### 1. Create MySQL Database

```sql
CREATE DATABASE marketplace_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your MySQL credentials
```

### 3. Install Dependencies

```bash
cd backend
python -m venv venv
source venv/bin/activate    # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 4. Run Migrations (Optional — tables auto-create on startup)

```bash
alembic revision --autogenerate -m "initial"
alembic upgrade head
```

### 5. Start the Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The admin user is auto-seeded on first startup using credentials from `.env`.

### 6. API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## API Route Summary

### Auth (`/api/auth`)
| Method | Endpoint       | Description              | Auth |
|--------|---------------|--------------------------|------|
| POST   | `/register`    | Register new user        | No   |
| POST   | `/login`       | Login, get JWT token     | No   |
| GET    | `/me`          | Get current user profile | Yes  |

### Users (`/api/users`)
| Method | Endpoint            | Description          | Auth  |
|--------|--------------------|-----------------------|-------|
| GET    | `/`                 | List all users        | Admin |
| GET    | `/{user_id}`        | Get user by ID        | Any   |
| PATCH  | `/{user_id}/role`   | Assign role to user   | Admin |
| PATCH  | `/me/profile`       | Update own profile    | Any   |

### Projects (`/api/projects`)
| Method | Endpoint           | Description              | Auth   |
|--------|--------------------|--------------------------|--------|
| POST   | `/`                 | Create project           | Buyer  |
| GET    | `/`                 | List projects (filtered) | Any    |
| GET    | `/my`               | Get buyer's own projects | Buyer  |
| GET    | `/{project_id}`     | Get project details      | Any    |
| PATCH  | `/{project_id}`     | Update project           | Buyer  |
| DELETE | `/{project_id}`     | Delete open project      | Owner/Admin |

### Requests (`/api/projects/{project_id}/requests`)
| Method | Endpoint                    | Description          | Auth   |
|--------|-----------------------------|----------------------|--------|
| POST   | `/`                          | Request to work      | Solver |
| GET    | `/`                          | List requests        | Buyer  |
| POST   | `/{request_id}/accept`       | Accept solver        | Buyer  |
| POST   | `/{request_id}/reject`       | Reject solver        | Buyer  |

### Tasks (`/api/projects/{project_id}/tasks`)
| Method | Endpoint        | Description        | Auth   |
|--------|-----------------|--------------------|--------|
| POST   | `/`              | Create task        | Solver |
| GET    | `/`              | List tasks         | Any    |
| GET    | `/{task_id}`     | Get task           | Any    |
| PATCH  | `/{task_id}`     | Update task        | Solver |
| DELETE | `/{task_id}`     | Delete todo task   | Solver |

### Submissions (`/api/...`)
| Method | Endpoint                                              | Description       | Auth   |
|--------|-------------------------------------------------------|-------------------|--------|
| POST   | `/projects/{pid}/tasks/{tid}/submissions`              | Upload ZIP        | Solver |
| GET    | `/projects/{pid}/tasks/{tid}/submissions`              | List submissions  | Buyer/Solver |
| POST   | `/submissions/{submission_id}/review`                  | Accept/reject     | Buyer  |

### Health
| Method | Endpoint       | Description   |
|--------|---------------|---------------|
| GET    | `/api/health`  | Health check  |

## Key Architectural Decisions

1. **Async-first**: All database operations use SQLAlchemy 2.0 async sessions via `asyncmy` for non-blocking I/O.
2. **Service layer separation**: Business logic lives in `services/`, keeping routers thin and testable.
3. **Dependency injection for auth**: `require_role()` factory creates role-based guards composed via FastAPI's `Depends()`.
4. **Strict state machine**: Project and task status transitions are enforced server-side — no skipping states.
5. **ZIP validation**: Uploads are validated for extension, content type, file integrity, and size before saving.
6. **Auto-seed admin**: The first admin user is created automatically on startup from environment config.
7. **UUID primary keys**: All entities use UUID strings for non-sequential, collision-resistant identifiers.
