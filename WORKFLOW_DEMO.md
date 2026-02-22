# Marketplace Project Workflow System — Demo Guide

## System Overview

A role-based marketplace where **Buyers** post projects and **Problem Solvers** compete to work on them, overseen by an **Admin**.

```
┌──────────┐       ┌──────────┐       ┌──────────────┐
│  Admin    │       │  Buyer   │       │Problem Solver│
│ (manages) │       │ (owns)   │       │  (executes)  │
└─────┬────┘       └─────┬────┘       └──────┬───────┘
      │                  │                    │
      │  Assigns roles   │  Creates project   │  Browses projects
      │─────────────────►│───────────────────►│
      │                  │                    │
      │                  │  ◄─── Requests ────│  Sends work request
      │                  │                    │
      │                  │  Accepts solver ──►│  Gets assigned
      │                  │                    │
      │                  │                    │  Creates tasks
      │                  │                    │  Submits ZIP files
      │                  │                    │
      │                  │  Reviews work      │
      │                  │  Accept / Reject ─►│
      │                  │                    │
      │                  │  All accepted ─────│  Project completed
      └──────────────────┴────────────────────┘
```

---

## Roles & Access

| Role             | Can do                                                                     | Cannot do                        |
|------------------|---------------------------------------------------------------------------|----------------------------------|
| **Admin**        | View all users, assign Buyer/Solver roles, view all projects              | Create projects, work on tasks   |
| **Buyer**        | Create projects, review requests, assign solvers, accept/reject work      | Request to work, submit files    |
| **Problem Solver** | Build profile, browse open projects, request work, create tasks, upload ZIPs | Create projects, assign roles  |

---

## Project Lifecycle — State Machine

```
    ┌────────┐    Buyer accepts    ┌──────────┐   Solver creates    ┌─────────────┐   All tasks    ┌───────────┐
    │  OPEN  │───── a solver ─────►│ ASSIGNED │──── first task ────►│ IN_PROGRESS │── accepted ──►│ COMPLETED │
    └────────┘                     └──────────┘                     └─────────────┘               └───────────┘
```

| Status        | Meaning                                  |
|---------------|------------------------------------------|
| **Open**      | Project posted, accepting solver requests |
| **Assigned**  | A solver has been chosen                  |
| **In Progress** | Solver is actively working on tasks     |
| **Completed** | All tasks accepted by the buyer           |

---

## Task Lifecycle — State Machine

```
    ┌──────┐   Solver starts   ┌─────────────┐   Solver uploads   ┌───────────┐   Buyer accepts   ┌───────────┐
    │ TODO │──────────────────►│ IN_PROGRESS │──── ZIP file ─────►│ SUBMITTED │─────────────────►│ COMPLETED │
    └──────┘                   └─────────────┘                    └───────────┘                   └───────────┘
                                      ▲                                 │
                                      │          Buyer rejects          │
                                      │◄────────────────────────────────┘
                                      │
                                ┌──────────┐
                                │ REJECTED │  (solver can fix and resubmit)
                                └──────────┘
```

---

## Step-by-Step Demo Walkthrough

### Pre-requisites

- Backend running: `uvicorn app.main:app --reload --port 8000`
- Frontend running: `npm run dev` (port 3000)
- MySQL database `marketplace_db` created
- Admin auto-seeded on first startup: `admin@marketplace.com` / `Admin@123`

---

### Step 1 — Admin Assigns Roles

1. **Login** as the admin at `/login`
   ```
   Email:    admin@marketplace.com
   Password: Admin@123
   ```
2. Navigate to **Users** in the sidebar
3. You'll see all registered users (default role: `solver`)
4. Click **"Make Buyer"** on a user to promote them to the Buyer role
5. The role badge updates immediately — that user can now create projects

> **What to show:** The admin dashboard, user list, and the role toggle animation.

---

### Step 2 — Buyer Creates a Project

1. **Login** as the buyer account
2. The dashboard shows "My Projects" count and a quick link
3. Click **"New Project"** (top-right button)
4. Fill in the form:
   ```
   Title:       E-commerce Dashboard Redesign
   Description: Redesign the merchant analytics dashboard with
                real-time charts, improved KPI cards, and mobile
                responsiveness.
   Budget:      5000
   Deadline:    (pick a future date)
   ```
5. Submit — you're redirected to the project detail page
6. The **lifecycle stepper** shows Step 1 (Open) highlighted

> **What to show:** The create form, the project card appearing in the list, and the lifecycle stepper on the detail page.

---

### Step 3 — Solvers Request to Work

1. **Register** a new account (or login as an existing solver)
2. Navigate to **Projects** — all open projects are visible
3. Use the **status filter pills** to filter by "Open"
4. Click into the project created in Step 2
5. Click **"Request to Work on This"**
6. A modal appears — type a message:
   ```
   I have 5 years of React experience and have built
   multiple analytics dashboards. I can deliver within
   2 weeks.
   ```
7. Submit the request

> **Repeat** with a second solver account to show multiple competing requests.

> **What to show:** The project browse view, status filter animation, and the request submission modal.

---

### Step 4 — Buyer Selects a Solver

1. **Login** as the buyer
2. Open the project — the **"Solver Requests"** section shows pending requests
3. Each request card shows the solver's name, email, and message
4. Click **"Accept"** on the preferred solver
5. Observe:
   - The accepted solver's card animates with a success state
   - All other requests are **auto-rejected**
   - The lifecycle stepper advances to Step 2 (**Assigned**)
   - The project header now shows the assigned solver's name

> **What to show:** The request cards, the accept/reject buttons, the animated stepper transition, and the auto-rejection of other requests.

---

### Step 5 — Solver Creates Tasks

1. **Login** as the assigned solver
2. Open the project — you now see the **Tasks** section with an "Add Task" button
3. Create multiple tasks:

   | Task                       | Description                           | Deadline   |
   |----------------------------|---------------------------------------|------------|
   | Setup project scaffolding  | Initialize Next.js + Tailwind config  | +3 days    |
   | Build KPI cards component  | Real-time metric cards with charts    | +7 days    |
   | Mobile responsive layout   | Adapt all views for mobile breakpoints| +10 days   |

4. After creating the **first task**, the lifecycle stepper advances to Step 3 (**In Progress**)
5. Each task appears as a card with status "To Do"

> **What to show:** The task creation modal, the tasks appearing with staggered animation, and the lifecycle stepper advancing on first task creation.

---

### Step 6 — Solver Submits Work

1. Click **"Start Working"** on a task — its status changes to **In Progress**
2. Click **"Submit Work"** — the upload modal appears
3. Select a `.zip` file from your machine
4. Optionally add notes:
   ```
   Scaffolding complete. Includes Next.js 14, Tailwind,
   ESLint, and folder structure per the spec.
   ```
5. Click **Upload** — watch the progress bar animate
6. The task status changes to **Submitted**
7. A submission entry appears under the task with file name and size

> **What to show:** The start → submit flow, the ZIP upload progress bar, and the status badge transition animation.

---

### Step 7 — Buyer Reviews Submissions

1. **Login** as the buyer
2. Open the project — each submitted task has a **"Review"** button
3. Click **Review** on a submission
4. The review modal shows file details and a feedback field

#### Accept flow:
1. Type feedback: `Looks great, clean structure!`
2. Click **Accept**
3. The task status transitions to **Completed** with a green badge
4. The submission shows "Accepted"

#### Reject flow:
1. Type feedback: `Missing mobile breakpoints. Please add responsive styles.`
2. Click **Reject**
3. The task status transitions to **Rejected**
4. The solver sees the feedback and can fix and **resubmit**

> **What to show:** Both the accept and reject flows. Emphasize the feedback loop — rejected tasks go back to the solver for resubmission.

---

### Step 8 — Project Completion

1. Once the buyer **accepts all tasks**, the project automatically transitions to **Completed**
2. The lifecycle stepper fills all 4 steps with green checkmarks
3. The progress bar animates across all steps

> **What to show:** Accept the final task and watch the stepper animate to completion.

---

## API Routes Quick Reference

| Area          | Method | Endpoint                                      | Role Required |
|---------------|--------|-----------------------------------------------|---------------|
| **Auth**      | POST   | `/api/auth/register`                          | None          |
|               | POST   | `/api/auth/login`                             | None          |
|               | GET    | `/api/auth/me`                                | Any           |
| **Users**     | GET    | `/api/users`                                  | Admin         |
|               | PATCH  | `/api/users/{id}/role`                        | Admin         |
|               | PATCH  | `/api/users/me/profile`                       | Any           |
| **Projects**  | POST   | `/api/projects`                               | Buyer         |
|               | GET    | `/api/projects`                               | Any           |
|               | GET    | `/api/projects/my`                            | Buyer         |
|               | GET    | `/api/projects/{id}`                          | Any           |
|               | PATCH  | `/api/projects/{id}`                          | Buyer         |
|               | DELETE | `/api/projects/{id}`                          | Owner/Admin   |
| **Requests**  | POST   | `/api/projects/{id}/requests`                 | Solver        |
|               | GET    | `/api/projects/{id}/requests`                 | Buyer         |
|               | POST   | `/api/projects/{id}/requests/{rid}/accept`    | Buyer         |
|               | POST   | `/api/projects/{id}/requests/{rid}/reject`    | Buyer         |
| **Tasks**     | POST   | `/api/projects/{id}/tasks`                    | Solver        |
|               | GET    | `/api/projects/{id}/tasks`                    | Any           |
|               | PATCH  | `/api/projects/{id}/tasks/{tid}`              | Solver        |
|               | DELETE | `/api/projects/{id}/tasks/{tid}`              | Solver        |
| **Submissions** | POST | `/api/projects/{id}/tasks/{tid}/submissions`  | Solver        |
|               | GET    | `/api/projects/{id}/tasks/{tid}/submissions`  | Buyer/Solver  |
|               | POST   | `/api/submissions/{sid}/review`               | Buyer         |

---

## Tech Stack

| Layer      | Technology                         |
|------------|------------------------------------|
| Frontend   | Next.js 16, React 19, Tailwind CSS |
| Animations | Framer Motion                      |
| Backend    | FastAPI (async), Python 3.11+      |
| Database   | MySQL 8 + SQLAlchemy 2.0 (async)   |
| Auth       | JWT (python-jose) + bcrypt         |
| Migrations | Alembic                            |

---

## Key Architectural Decisions

1. **Strict state machine enforcement** — All status transitions are validated server-side. The frontend cannot skip states or send invalid transitions.

2. **Auto-rejection** — When a buyer accepts one solver, all other pending requests are automatically rejected in a single transaction.

3. **Auto-completion** — When all tasks in a project reach "completed" status, the project auto-transitions to "completed".

4. **Service layer pattern** — Business logic lives in `services/`, keeping route handlers thin and testable. No business logic in the frontend.

5. **Role-based dependency injection** — The `require_role()` factory generates FastAPI dependencies that block unauthorized access before the route handler runs.

6. **ZIP integrity validation** — Uploaded files are checked for extension, content type, size limits, and archive integrity before being saved.

7. **Animated state communication** — Every status transition has a corresponding visual animation (stepper, badge, card) so the user always understands what changed and why.
