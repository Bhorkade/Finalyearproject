# HireReady Platform - Database Architecture & Schema

Database Name: **`hireready`**  
Local Connection String: **`mongodb://127.0.0.1:27017/hireready`**

---

## 1. Collections & Schemas

### 1.1 `users` Collection
Stores both Owner and Student accounts.

| Field | Type | Required | Default | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Yes | Auto | Unique identifier |
| `name` | String | Yes | - | User full name |
| `email` | String | Yes | - | Unique, lowercase, indexed |
| `password` | String | Yes | - | bcrypt hashed password |
| `role` | String | Yes | `'student'` | Enum: `['owner', 'student']` |
| `targetRole` | String | No | `'Software Engineer'` | Professional designation |
| `phone` | String | No | `''` | Contact number |
| `location` | String | No | `''` | Geographical location |
| `bio` | String | No | `''` | Career summary statement |
| `skills` | Array[String] | No | `[]` | Technical tags |
| `avatar` | String | No | Unsplash URL | Profile picture |
| `streak` | Number | No | `1` | Consecutive days active |
| `xp` | Number | No | `100` | Platform experience points |
| `level` | String | No | `'Level 1 - Tech Contender'` | Candidate level |
| `atsScore` | Number | No | `85` | ATS resume match score |
| `status` | String | No | `'active'` | Enum: `['active', 'inactive', 'suspended']` |
| `lastLogin` | Date | No | - | Timestamp of most recent login |
| `lastActivity` | Date | No | `Date.now` | Used for active session window calculation |
| `loginCount` | Number | No | `0` | Total successful sign-ins |
| `createdAt` | Date | Auto | `Date.now` | Registration timestamp |
| `updatedAt` | Date | Auto | `Date.now` | Last update timestamp |

---

### 1.2 `courses` Collection
Stores LMS masterclasses and syllabus.

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Yes | Unique identifier |
| `title` | String | Yes | Course title |
| `description`| String | Yes | Course summary |
| `category` | String | Yes | e.g. `'Development'`, `'Algorithms'`, `'AI & ML'`, `'DevOps'` |
| `difficulty` | String | No | `'Beginner'`, `'Intermediate'`, `'Advanced'`, `'All Levels'` |
| `duration` | String | No | e.g. `'32 Hours'` |
| `thumbnail` | String | No | Image URL |
| `instructor` | String | No | Instructor full name |
| `rating` | Number | No | Default: `4.9` |
| `reviewsCount`| Number | No | Default: `120` |
| `isPublished`| Boolean | Yes | Default: `true` (Control for public visibility) |
| `modules` | Array[Module]| No | Embedded module titles and lessons |
| `tags` | Array[String]| No | Technical topic keywords |
| `createdAt` | Date | Auto | Creation timestamp |

---

### 1.3 `enrollments` Collection
Tracks student course enrollments and lesson progress.

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Yes | Unique identifier |
| `student` | ObjectId | Yes | Ref to `User` |
| `course` | ObjectId | Yes | Ref to `Course` |
| `progress` | Number | No | 0 - 100 percentage |
| `completedLessons` | Array[String] | No | Lesson ID references |
| `status` | String | No | `'in-progress'` or `'completed'` |
| `enrolledAt` | Date | Auto | Enrollment timestamp |

> **Compound Index**: `{ student: 1, course: 1 }` (unique: true) prevents duplicate enrollments.

---

### 1.4 `loginevents` Collection
Stores authentication audit trail.

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Yes | Unique identifier |
| `user` | ObjectId | No | Ref to `User` (if account exists) |
| `email` | String | Yes | Login email attempted |
| `name` | String | No | User full name |
| `role` | String | No | `'owner'` or `'student'` |
| `ipAddress` | String | No | Remote IP address |
| `userAgent` | String | No | Browser/device user agent |
| `status` | String | Yes | `'success'` or `'failed'` |
| `loginAt` | Date | Yes | Timestamp of login attempt |
| `logoutAt` | Date | No | Timestamp of session logout |

---

### 1.5 `activitylogs` Collection
Records platform operational events.

| Field | Type | Required | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Yes | Unique identifier |
| `user` | ObjectId | No | Ref to `User` who performed action |
| `userName` | String | No | Name at time of action |
| `userRole` | String | No | Role at time of action |
| `action` | String | Yes | e.g. `'COURSE_CREATED'`, `'USER_LOGIN'`, `'PROFILE_UPDATED'` |
| `details` | String | No | Human-readable description |
| `entityType` | String | No | Target entity (e.g. `'Course'`, `'User'`) |
| `entityId` | String | No | ID of target entity |
| `ipAddress` | String | No | Source IP |
| `createdAt` | Date | Auto | Timestamp |

---

## 2. Inspecting Data with MongoDB Compass

1. Open **MongoDB Compass**.
2. In the connection string bar, enter:
   ```text
   mongodb://127.0.0.1:27017
   ```
3. Click **Connect**.
4. In the left navigation tree, select the database **`hireready`**.
5. You can view all 5 collections:
   * `users`
   * `courses`
   * `enrollments`
   * `loginevents`
   * `activitylogs`
