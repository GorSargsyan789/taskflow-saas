# TaskFlow — Full Stack Project Management SaaS

TaskFlow is a portfolio-ready project management application built with **React + TypeScript**, **Java + Spring Boot**, and **PostgreSQL**. It provides authenticated workspaces, project boards, task workflows, team membership, and task discussions.

## Features

- Email/password registration and login with BCrypt password hashing and JWT authentication.
- Personal project workspace with create, update, and delete operations.
- Project team: add an existing TaskFlow user by email and remove members.
- Kanban board with To do, In progress, and Completed columns.
- Drag-and-drop task status updates.
- Task creation, editing, deletion, priorities, due dates, and assignees.
- Task comment threads.
- Search across task titles, descriptions, and assignees.
- Responsive dashboard, progress cards, overdue indicators, and project colors.
- Docker Compose setup for PostgreSQL, Spring Boot API, and frontend.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons |
| Backend | Java 17, Spring Boot 3, Spring Security, Spring Data JPA, JWT |
| Database | PostgreSQL 16 |
| Testing foundation | Spring Boot Test, Spring Security Test |
| Deployment | Docker, Docker Compose, Nginx |

## Run with Docker (recommended)

Requirements: Docker Desktop or Docker Engine with the Compose plugin.

From the project root:

```bash
docker compose up --build
```

Open:

- Frontend: http://localhost:4173
- Backend: http://localhost:8080

The first build downloads Maven and npm dependencies inside Docker. The database data is persisted in the `taskflow_data` volume.

To stop the stack:

```bash
docker compose down
```

To stop and remove the database volume too:

```bash
docker compose down -v
```

## Run locally without Docker

### 1. Start PostgreSQL

Create a database and user (or use your own connection details):

```sql
CREATE USER taskflow WITH PASSWORD 'taskflow';
CREATE DATABASE taskflow OWNER taskflow;
```

### 2. Start the backend

Requirements: Java 17+ and Maven 3.9+.

```bash
cd backend
mvn spring-boot:run
```

The API starts at `http://localhost:8080`. Environment variables can override the defaults:

```text
DB_URL=jdbc:postgresql://localhost:5432/taskflow
DB_USERNAME=taskflow
DB_PASSWORD=taskflow
FRONTEND_URL=http://localhost:5173
JWT_SECRET=<base64-encoded-secret-at-least-32-bytes>
```

### 3. Start the frontend

Requirements: Node.js 20.19+ or 22.12+.

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## Main API routes

All routes except `/api/auth/register` and `/api/auth/login` require `Authorization: Bearer <token>`.

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in and receive JWT |
| GET | `/api/auth/me` | Current user |
| GET / POST | `/api/projects` | List or create projects |
| GET / PUT / DELETE | `/api/projects/{id}` | Read, update, or delete project |
| GET / POST | `/api/projects/{id}/members` | List or add members |
| DELETE | `/api/projects/{id}/members/{userId}` | Remove member |
| GET / POST | `/api/projects/{id}/tasks` | List or create tasks |
| PUT / DELETE | `/api/projects/{id}/tasks/{taskId}` | Update or delete task |
| PATCH | `/api/projects/{id}/tasks/{taskId}/status` | Move task between columns |
| GET / POST | `/api/projects/{id}/tasks/{taskId}/comments` | List or add comments |

## Project structure

```text
taskflow/
├── backend/
│   ├── src/main/java/com/taskflow/
│   │   ├── config/          # Spring Security and CORS
│   │   ├── controller/      # REST API controllers and error handling
│   │   ├── dto/             # Request and response DTOs
│   │   ├── model/           # JPA entities and enums
│   │   ├── repository/      # Spring Data repositories
│   │   └── security/        # JWT filter and token service
│   └── src/main/resources/application.yml
├── frontend/
│   ├── src/App.tsx          # Dashboard and application screens
│   ├── src/api.ts           # Typed API client
│   └── src/index.css        # Responsive visual system
├── docker-compose.yml
└── README.md
```

## Important production notes

This repository is an MVP starter, not a hardened production deployment. Before public launch:

1. Set a unique, strong `JWT_SECRET` through your hosting provider's secret manager. Never commit production secrets.
2. Restrict CORS to the exact deployed frontend origin.
3. Use HTTPS and managed PostgreSQL backups.
4. Add email verification, password reset, rate limiting, audit logging, and automated integration tests.
5. Consider Flyway or Liquibase migrations instead of relying on Hibernate `ddl-auto: update`.
6. Review project/member permissions and add tests for every authorization rule before handling sensitive data.

## License

MIT — add your preferred copyright holder before publishing.
