# HireReady AI - REST API Documentation

Base URL: `http://localhost:5000/api`

Authentication uses **JWT** tokens passed either via:
1. `Cookie: token=<jwt_token>` (HttpOnly cookie)
2. `Authorization: Bearer <jwt_token>` (Header)

---

## 1. Authentication Endpoints (`/api/auth`)

### 1.1 Register Student
* **Endpoint**: `POST /api/auth/register`
* **Access**: Public
* **Description**: Creates a new candidate student account with hashed password. (Public registrations strictly assign `role: "student"`).
* **Request Body**:
```json
{
  "name": "Jordan Lee",
  "email": "jordan@example.com",
  "password": "Password123!",
  "targetRole": "Full-Stack Engineer"
}
```
* **Success Response (201)**:
```json
{
  "success": true,
  "message": "Account registered successfully! Welcome to HireReady.",
  "data": {
    "user": {
      "_id": "6741b...",
      "name": "Jordan Lee",
      "email": "jordan@example.com",
      "role": "student",
      "targetRole": "Full-Stack Engineer"
    },
    "token": "eyJhbGciOi..."
  }
}
```

### 1.2 User Login (Candidates & Students)
* **Endpoint**: `POST /api/auth/login`
* **Access**: Public
* **Description**: Verifies candidate password against bcrypt hash, updates `lastLogin`, `loginCount`, logs a `LoginEvent`, and returns session.
* **Request Body**:
```json
{
  "email": "student.demo@hireready.ai",
  "password": "Student123!"
}
```
* **Success Response (200)**: Sets HttpOnly `token` cookie and returns safe user profile and JWT.

### 1.3 Dedicated Owner / Admin Login
* **Endpoint**: `POST /api/auth/owner-login`
* **Access**: Restricted to Platform Owner
* **Description**: Secure authentication strictly for the single configured Owner account (`OWNER_EMAIL`). Verifies password against `OWNER_PASSWORD_HASH` and enforces owner session integrity.
* **Request Body**:
```json
{
  "email": "bhorkadeshrikar154@gmail.com",
  "password": "<owner_password>"
}
```
* **Success Response (200)**: Sets HttpOnly `token` cookie and returns owner profile and JWT.

### 1.4 User Logout
* **Endpoint**: `POST /api/auth/logout`
* **Access**: Authenticated
* **Description**: Updates `logoutAt` on the recent `LoginEvent` record, logs activity, and clears the authentication cookie.

### 1.4 Get Current User Profile
* **Endpoint**: `GET /api/auth/me`
* **Access**: Authenticated
* **Description**: Returns the authenticated user's profile and role.

---

## 2. Owner Administration Endpoints (`/api/admin`)

> **Protected**: All `/api/admin/*` endpoints require authentication and `role === 'owner'`.

### 2.1 Get Real Platform Statistics
* **Endpoint**: `GET /api/admin/stats`
* **Description**: Aggregates real metrics directly from MongoDB collections.
* **Response (200)**:
```json
{
  "success": true,
  "data": {
    "metrics": {
      "totalUsers": 2,
      "totalStudents": 1,
      "newRegistrationsToday": 1,
      "totalCourses": 4,
      "publishedCourses": 4,
      "totalEnrollments": 2,
      "successfulLoginsToday": 3,
      "activeUsersCount": 1
    },
    "recentStudents": [...],
    "recentLogins": [...],
    "recentActivities": [...]
  }
}
```

### 2.2 Get Students Directory
* **Endpoint**: `GET /api/admin/students`
* **Query Params**: `search` (optional string), `status` (optional: 'active' | 'suspended')
* **Description**: Lists all candidate accounts with real enrollment counts, lastLogin, and online presence.

### 2.3 Get Student Details
* **Endpoint**: `GET /api/admin/students/:id`
* **Description**: Retrieves detailed candidate profile, enrolled courses, and login audit trail.

### 2.4 Update Student Status
* **Endpoint**: `PATCH /api/admin/students/:id/status`
* **Request Body**: `{ "status": "suspended" | "active" }`
* **Description**: Allows Owner to suspend or activate a student's access.

### 2.5 Get Platform Login History Audit
* **Endpoint**: `GET /api/admin/login-history`
* **Query Params**: `page`, `limit`, `search`
* **Description**: Retrieves historical login events from `LoginEvents` collection.

### 2.6 Get Active Users
* **Endpoint**: `GET /api/admin/active-users`
* **Description**: Returns all users with activity within the last 30 minutes.

### 2.7 Get Platform Activities
* **Endpoint**: `GET /api/admin/activities`
* **Description**: Returns chronological system activity stream logs.

---

## 3. Courses Endpoints (`/api/courses`)

### 3.1 List Courses
* **Endpoint**: `GET /api/courses`
* **Access**: Public / Authenticated
* **Query Params**: `category`, `difficulty`, `search`
* **Description**: Returns published courses (or all courses if called by the Owner).

### 3.2 Get Course Details
* **Endpoint**: `GET /api/courses/:id`
* **Description**: Retrieves full course curriculum, modules, lessons, and metadata.

### 3.3 Create Course
* **Endpoint**: `POST /api/courses`
* **Access**: Owner Only
* **Request Body**:
```json
{
  "title": "Distributed Systems with Go",
  "description": "Architect high-performance distributed systems.",
  "category": "Development",
  "difficulty": "Advanced",
  "duration": "25 Hours",
  "thumbnail": "https://images.unsplash.com/...",
  "instructor": "Dr. Sarah Jenkins",
  "tags": ["Go", "Distributed", "Microservices"]
}
```

### 3.4 Update Course
* **Endpoint**: `PUT /api/courses/:id`
* **Access**: Owner Only

### 3.5 Delete Course
* **Endpoint**: `DELETE /api/courses/:id`
* **Access**: Owner Only
* **Description**: Deletes course and cascaded enrollment records.

### 3.6 Publish / Unpublish Course
* **Endpoint**: `PATCH /api/courses/:id/publish`
* **Access**: Owner Only

---

## 4. Enrollment & Progress Endpoints (`/api/enrollments`)

### 4.1 Enroll in Course
* **Endpoint**: `POST /api/enrollments`
* **Access**: Authenticated Student
* **Request Body**: `{ "courseId": "6741b..." }`

### 4.2 Get My Enrollments
* **Endpoint**: `GET /api/enrollments/my`
* **Access**: Authenticated Student
* **Description**: Returns all enrolled masterclasses with percentage progress.

### 4.3 Update Learning Progress
* **Endpoint**: `PATCH /api/enrollments/:id/progress`
* **Access**: Authenticated Student
* **Request Body**: `{ "progress": 50, "lessonId": "lesson-1" }`

---

## 5. Profile Endpoints (`/api/profile`)

### 5.1 Get Profile
* **Endpoint**: `GET /api/profile`
* **Access**: Authenticated

### 5.2 Update Profile
* **Endpoint**: `PUT /api/profile`
* **Access**: Authenticated
* **Description**: Allows updating `name`, `targetRole`, `phone`, `location`, `bio`, `skills`, `atsScore`. (Role escalations are strictly stripped in the controller).
