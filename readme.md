# Task Grading Hub - Backend API

A RESTful API that streamlines collecting, grading, and giving feedback on programming tasks submitted by students. An administrator (the instructor) publishes tasks and grades submissions, while students register, submit their solutions as PDF files, and track their grades.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Roles and Permissions](#roles-and-permissions)
- [Data Models](#data-models)
- [API Endpoints](#api-endpoints)
- [Business Rules](#business-rules)
- [File Uploads](#file-uploads)
- [Internationalization](#internationalization)
- [Error Handling](#error-handling)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Future Improvements](#future-improvements)

## Features

- JWT-based authentication with hashed passwords
- Role-based authorization (`student` and `admin`)
- Admin can create, edit, and delete tasks (soft delete when submissions exist)
- Students can submit a PDF solution before the deadline and re-submit until it is graded
- PDF storage on Cloudinary with automatic cleanup of replaced or rejected files
- Admin can review submissions, filter and paginate them, and grade with feedback
- Students can only see their own submissions and grades
- Multi-language API messages (English / Arabic) based on the `Accept-Language` header
- Unified response format and centralized error handling

## Tech Stack

| Area | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Express.js |
| Language | TypeScript |
| Database | MongoDB (Atlas cluster) with Mongoose |
| Authentication | JSON Web Tokens (jsonwebtoken) |
| Password hashing | bcrypt |
| File upload | Multer + multer-storage-cloudinary |
| File storage | Cloudinary |
| Internationalization | i18next + i18next-http-middleware |

## Architecture

The backend follows a layered structure:

```
Client (Frontend)
   -> Routes
      -> Middlewares (authenticate, authorize, upload, i18n)
         -> Controllers (business logic)
            -> Models (Mongoose schemas) -> MongoDB
            -> Cloudinary (PDF storage)
```

- **Routes** define endpoints and attach the proper middlewares.
- **Middlewares** handle authentication (401), authorization (403), file parsing/upload, and language detection.
- **Controllers** contain the business logic and return responses in a unified format.
- **Models** define the MongoDB schemas and indexes.

## Roles and Permissions

| Action | Student | Admin | Unauthenticated |
|---|:---:|:---:|:---:|
| Register / Login | yes | yes | yes |
| View tasks | yes | yes | no |
| Create / edit / delete tasks | no | yes | no |
| Submit / re-submit a task | yes | no | no |
| View own submissions and grades | yes | no | no |
| View all submissions | no | yes | no |
| Grade a submission | no | yes | no |

- No token or invalid token: `401 UNAUTHORIZED`
- Valid token but insufficient role or accessing another student's data: `403 FORBIDDEN`

## Data Models

### User

| Field | Type | Notes |
|---|---|---|
| name | String | required |
| email | String | required, unique, lowercase |
| studentId | String | required, unique |
| password | String | hashed, `select: false` |
| role | `student` / `admin` | defaults to `student` |

### Task

| Field | Type | Notes |
|---|---|---|
| title | String | required |
| description | String | required |
| deadline | Date | required |
| maxGrade | Number | required, min 1 |
| createdBy | ObjectId (User) | the admin who created it |
| attachmentUrl / attachmentPublicId | String | optional task file |
| isDeleted / deletedAt | Boolean / Date | soft delete |

### Submission

| Field | Type | Notes |
|---|---|---|
| task | ObjectId (Task) | required |
| student | ObjectId (User) | required |
| fileUrl | String | Cloudinary URL of the PDF |
| filePublicId | String | used to delete the file from Cloudinary |
| submittedAt | Date | time of the latest submission |
| status | `submitted` / `graded` | defaults to `submitted` |
| grade | Number | null until graded |
| feedback | String | instructor's comment |
| gradedAt | Date | time of grading |

Indexes:
- Unique compound index on `(task, student)`: one submission per student per task.
- Index on `(task, status)`: fast listing of a task's submissions.

A task's per-student state (`pending`, `submitted`, `graded`) is derived from the Submission collection rather than stored on the Task, since it differs for every student.

## API Endpoints

> Base URL: `/api`. Protected endpoints require the header `Authorization: Bearer <token>`. Adjust the paths below to match your actual route definitions.

### Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a new student (role is always `student`) |
| POST | `/auth/login` | Public | Login and receive a JWT |

### Tasks

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/tasks` | Admin | Create a task |
| GET | `/tasks` | Authenticated | List tasks (paginated) |
| GET | `/tasks/:id` | Authenticated | Get one task |
| PUT | `/tasks/:id` | Admin | Edit a task |
| DELETE | `/tasks/:id` | Admin | Delete a task |

### Submissions

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/tasks/:taskId/submissions` | Student | Submit a PDF (`multipart/form-data`, field name `file`) |
| PUT | `/tasks/:taskId/submissions/me` | Student | Replace the PDF before the deadline, only if not graded |
| GET | `/submissions/me` | Student | List own submissions and grades |
| GET | `/submissions` | Admin | List all submissions with filters (`student`, `task`, `status`, `grade`) and pagination |
| GET | `/submissions/:id` | Owner / Admin | Get one submission |
| PATCH | `/submissions/:id/grade` | Admin | Grade a submission with `{ grade, feedback }` |

### Example: Submit a task

```js
const formData = new FormData();
formData.append("file", pdfFile);

await fetch(`/api/tasks/${taskId}/submissions`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}` },
  body: formData, // do not set Content-Type manually
});
```

### Response format

```json
{
  "status": "success",
  "message": "Task created successfully",
  "data": { }
}
```

## Business Rules

1. **Deadline:** submissions and re-submissions are rejected once the task deadline has passed.
2. **PDF only:** only `application/pdf` files up to 10 MB are accepted.
3. **One submission per student per task:** enforced by a unique index; duplicates return `409`.
4. **Re-submit:** allowed before the deadline, and only while the submission is still `submitted` (not graded).
5. **Grading:** `0 <= grade <= task.maxGrade`; the status becomes `graded` and `gradedAt` is set. The grade can be edited later through the same endpoint.
6. **Privacy:** students can only access their own submissions.
7. **Admin accounts:** registration always creates a student. The instructor account is created directly in the database or with a seed script.
8. **Soft delete:** tasks that already have submissions are marked `isDeleted` instead of being removed, preserving students' grades.
9. **Security:** passwords are hashed with bcrypt, secrets live in `.env`, and the user id always comes from the JWT, never from the request body.

## File Uploads

- Multer parses `multipart/form-data` and validates file type and size.
- With `multer-storage-cloudinary`, the file is uploaded to Cloudinary by the middleware and `req.file.path` / `req.file.filename` hold the URL and `public_id`.
- Because the upload happens before the controller runs, any rejected request (deadline passed, duplicate, DB failure) triggers a cleanup (`safeDeleteFile`) so no orphan files remain.
- On re-submit, the database is updated first, then the previous file is deleted from Cloudinary.
- PDFs are uploaded with `resource_type: "raw"`, and deletion must use the same type.
- Cloudinary blocks PDF/ZIP delivery by default on new accounts. Enable it in **Settings > Security > PDF and ZIP files delivery**.

## Internationalization

- The client sends the `Accept-Language` header (`en` or `ar`).
- `i18next-http-middleware` detects the language and exposes `req.t()`.
- Only API messages are translated. User-generated content (task titles, feedback) and enums (`submitted`, `graded`) are not.
- Translation files live in `src/locales/<lang>/translation.json`. English is the fallback.

## Error Handling

- A centralized `ErrorHandler` wraps controllers and returns a unified error response.
- Mongoose `ValidationError` and `CastError`, Multer errors, and duplicate key errors (`11000`) map to `400` / `409` instead of `500`.
- Unexpected errors return `500` without leaking internal details.

## Getting Started

### Prerequisites

- Node.js 18+
- A MongoDB cluster (e.g. MongoDB Atlas)
- A Cloudinary account

### Installation

```bash
git clone <your-repo-url>
cd <project-folder>
npm install
```

### Run

```bash
# development
npm run dev

# production
npm run build
npm start
```

### Seed the admin account

The instructor account is not created through the public register endpoint. Create it with a seed script or directly in the database with `role: "admin"` and a hashed password.

## Environment Variables

Create a `.env` file in the project root:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=1d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Never commit `.env` to version control.

## Project Structure

```
src/
  config/         # Cloudinary, i18n, database connection
  controllers/    # Auth, task, and submission logic
  locales/        # en / ar translation files
  middlewares/    # authenticate, authorize, upload
  models/         # User, Task, Submission schemas
  routes/         # Route definitions
  types/          # Global Express type declarations
  utils/          # createResponse, error handler, Cloudinary helpers
  app.ts
server.ts
```

## Future Improvements

- Refresh tokens
- Private files with Cloudinary signed URLs (authenticated delivery)
- Late submissions with an `isLate` flag
- Input validation with Zod or Joi
- Per-student status merged into the tasks list
- Unit and integration tests
- Rate limiting and security headers (helmet)