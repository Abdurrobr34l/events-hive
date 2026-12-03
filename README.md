# EventHive – Event Management & Ticket Booking API

A RESTful backend API for managing events and handling ticket bookings. EventHive allows users to register as attendees or organizers, explore events, manage event listings, book tickets, and manage their bookings.

Built with **Node.js, Express.js, TypeScript, and PostgreSQL**, following a modular, layered architecture.

---

## Live API

Base URL: https://event-hive-khaki.vercel.app/

View all Events:
https://event-hive-khaki.vercel.app/api/v1/events

## Features

### Authentication & Authorization
- User registration and login.
- Secure password hashing using bcrypt.
- JWT-based authentication.
- Role-based access control (Attendee and Organizer).
- Support for Bearer Token and raw JWT authorization headers.

### Event Management
- Create events as an organizer.
- Retrieve all available events.
- Search events by title or description.
- Retrieve individual event details with organizer information.
- Update events with partial updates.
- Delete events while preventing deletion when confirmed bookings exist.
- Automatically manage available seats when event capacity changes.

### Ticket Booking
- Book tickets for upcoming events.
- Automatically calculate the total booking price.
- Prevent booking more tickets than available seats.
- Prevent organizers from booking their own events.
- Retrieve personal booking history.
- Cancel existing bookings.
- Automatically restore available seats after cancellation.
- Prevent duplicate cancellations.

### Security & Data Integrity
- Centralized error-handling middleware.
- Custom application error class.
- Parameterized SQL queries to prevent SQL injection.
- Database transactions for booking and cancellation operations.
- Row-level locking (`SELECT FOR UPDATE`) to prevent concurrent overbooking.
- Input validation in the service layer.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js 5 | Backend framework |
| TypeScript | Type safety |
| PostgreSQL | Relational database |
| pg | PostgreSQL connection and queries |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT authentication |
| dotenv | Environment variable management |
| cors | Cross-origin resource sharing |

---

## Project Structure

The project follows a modular, feature-based architecture with separation of concerns.

```text
event-hive/
│
├── src/
│   ├── config/
│   │   ├── db.ts
│   │   └── env.ts
│   │
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── role.middleware.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.interface.ts
│   │   │   ├── auth.repository.ts
│   │   │   ├── auth.route.ts
│   │   │   └── auth.service.ts
│   │   │
│   │   ├── event/
│   │   │   ├── event.controller.ts
│   │   │   ├── event.interface.ts
│   │   │   ├── event.repository.ts
│   │   │   ├── event.route.ts
│   │   │   └── event.service.ts
│   │   │
│   │   └── booking/
│   │       ├── booking.controller.ts
│   │       ├── booking.interface.ts
│   │       ├── booking.repository.ts
│   │       ├── booking.route.ts
│   │       └── booking.service.ts
│   │
│   ├── types/
│   │   └── express.d.ts
│   │
│   ├── utils/
│   │   ├── app-error.ts
│   │   └── response.ts
│   │
│   ├── app.ts
│   └── server.ts
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
└── tsconfig.json
```

### Architecture Overview

The application uses a layered architecture:

```text
Client Request
      |
      v
    Routes
      |
      v
  Middleware
      |
      v
  Controller
      |
      v
   Service
      |
      v
  Repository
      |
      v
  PostgreSQL
```

**Responsibilities:**

- **Routes:** Define API endpoints and connect middleware with controllers.
- **Middleware:** Handle authentication, authorization, and centralized errors.
- **Controllers:** Handle HTTP requests and responses.
- **Services:** Handle business logic and input validation.
- **Repositories:** Handle database queries and transactions.
- **Config:** Manage database connections and environment configuration.
- **Utils:** Provide reusable utilities such as custom errors and standardized responses.

---

## Database Design

EventHive uses PostgreSQL with three main relational tables.

### 1. Users

Stores account information and user roles.

| Column | Description |
|---|---|
| id | Primary key |
| name | User's full name |
| email | Unique email address |
| password | Hashed password |
| role | attendee or organizer |
| created_at | Account creation timestamp |
| updated_at | Last update timestamp |

### 2. Events

Stores event information and seat availability.

| Column | Description |
|---|---|
| id | Primary key |
| title | Event title |
| description | Event description |
| category | Event category |
| date | Event date and time |
| location | Event location |
| total_seats | Total ticket capacity |
| available_seats | Remaining available seats |
| price | Price per ticket |
| organizer_id | Foreign key referencing users |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

### 3. Bookings

Stores ticket booking information.

| Column | Description |
|---|---|
| id | Primary key |
| event_id | Foreign key referencing events |
| attendee_id | Foreign key referencing users |
| tickets_booked | Number of tickets |
| total_price | Total booking amount |
| status | confirmed or cancelled |
| created_at | Booking timestamp |
| updated_at | Last update timestamp |

**Database relationships:**
- One user can organize multiple events.
- One user can create multiple bookings.
- One event can have multiple bookings.
- Deleting an event cascades to its associated bookings.

---

## User Roles & Permissions

EventHive supports two user roles:

| Feature | Attendee | Organizer |
|---|:---:|:---:|
| Register / Login | ✓ | ✓ |
| Browse events | ✓ | ✓ |
| Search events | ✓ | ✓ |
| View event details | ✓ | ✓ |
| Book tickets | ✓ | ✓* |
| View own bookings | ✓ | ✓ |
| Cancel own bookings | ✓ | ✓ |
| Create events | ✗ | ✓ |
| Update own events | ✗ | ✓ |
| Delete own events | ✗ | ✓ |

*Organizers can book other organizers' events but cannot book their own events.*

---

## API Endpoints

Base URL:

```text
http://localhost:3000/api/v1
```

### Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/auth/signup` | Register a new user | Public |
| POST | `/auth/login` | Login and receive JWT | Public |

### Events

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/events` | Create an event | Organizer |
| GET | `/events` | Retrieve all events | Public |
| GET | `/events?search=keyword` | Search events | Public |
| GET | `/events/:id` | Retrieve event details | Public |
| PATCH | `/events/:id` | Update an event | Event Owner |
| DELETE | `/events/:id` | Delete an event | Event Owner |

### Bookings

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/bookings` | Book event tickets | Authenticated |
| GET | `/bookings` | Retrieve personal bookings | Authenticated |
| PATCH | `/bookings/:id/cancel` | Cancel a booking | Booking Owner |

---

### API Request Details & Response Status Codes

All protected endpoints require a JWT token in the Authorization header:

```http
Authorization: Bearer <your_jwt_token>
```

#### 1. Authentication

**POST `/auth/signup`**

Request Body:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "attendee"
}
```

| Field | Type | Required |
|---|---|---|
| name | string | Yes |
| email | string | Yes |
| password | string | Yes |
| role | string | No (defaults to attendee) |

Allowed roles: `attendee`, `organizer`.

Status Codes: `201` Registered successfully, `400` Invalid input, `409` Email already exists.

**POST `/auth/login`**

Request Body:
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

| Field | Type | Required |
|---|---|---|
| email | string | Yes |
| password | string | Yes |

Status Codes: `200` Login successful, `400` Invalid input, `401` Invalid credentials.

#### 2. Events

**POST `/events`**

Access: Organizer only.

Request Body:
```json
{
  "title": "Web Development Workshop",
  "description": "A practical web development workshop.",
  "category": "Technology",
  "date": "2027-01-15T10:00:00",
  "location": "Chattogram",
  "total_seats": 100,
  "price": 500
}
```

| Field | Type | Required |
|---|---|---|
| title | string | Yes |
| description | string | Yes |
| category | string | Yes |
| date | string | Yes |
| location | string | Yes |
| total_seats | number | Yes |
| price | number | Yes |

The `organizer_id` is automatically taken from the authenticated user's JWT.

Status Codes: `201` Created, `400` Invalid input, `401` Authentication required, `403` Organizer access required.

**GET `/events`**

Access: Public.

Optional query parameter:

| Parameter | Type | Description |
|---|---|---|
| search | string | Search events by title or description |

Example:
```http
GET /events?search=workshop
```

Status Codes: `200` Events retrieved successfully.

**GET `/events/:id`**

Access: Public.

Path parameter: `id` – Event ID.

Status Codes: `200` Retrieved successfully, `400` Invalid event ID, `404` Event not found.

**PATCH `/events/:id`**

Access: Event owner (Organizer).

Request Body (all fields are optional, but at least one must be provided):
```json
{
  "title": "Updated Web Development Workshop",
  "price": 600,
  "total_seats": 120
}
```

Allowed fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

Status Codes: `200` Updated successfully, `400` Invalid input or insufficient capacity, `401` Authentication required, `403` Not the event owner, `404` Event not found.

**DELETE `/events/:id`**

Access: Event owner (Organizer).

Request Body: None.

Status Codes: `200` Deleted successfully, `400` Event has confirmed bookings, `401` Authentication required, `403` Not the event owner, `404` Event not found.

#### 3. Bookings

**POST `/bookings`**

Access: Authenticated attendees and organizers. Organizers cannot book their own events.

Request Body:
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

| Field | Type | Required |
|---|---|---|
| event_id | number | Yes |
| tickets_booked | number | Yes |

Status Codes: `201` Booking successful, `400` Invalid input or insufficient seats, `401` Authentication required, `403` Cannot book own event, `404` Event not found.

**GET `/bookings`**

Access: Authenticated users.

Request Body: None.

Returns the authenticated user's bookings, ordered by newest first.

Status Codes: `200` Retrieved successfully, `401` Authentication required.

**PATCH `/bookings/:id/cancel`**

Access: Booking owner.

Path parameter: `id` – Booking ID.

Request Body: None.

Status Codes: `200` Cancelled successfully, `400` Event has already passed, `401` Authentication required, `403` Not the booking owner, `404` Booking not found, `409` Booking already cancelled.


## Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js (LTS)
- npm
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Abdurrobr34l/events-hive.git
```

### 2. Navigate to the Project

```bash
cd events-hive
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root.

```env
PORT=3000

DATABASE_URL=your_postgresql_connection_string

JWT_SECRET=your_secret_key

JWT_EXPIRES_IN=1d
```

Replace the placeholder values with your actual PostgreSQL connection string and a secure JWT secret.

**Important:** Never commit your `.env` file or expose your database credentials.

### 5. Start the Development Server

```bash
npm run dev
```

The API should now be available at:

```text
http://localhost:3000
```

---

## Example API Requests

### User Registration

**POST** `/api/v1/auth/signup`

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "attendee"
}
```

### User Login

**POST** `/api/v1/auth/login`

```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

### Create an Event

**POST** `/api/v1/events`

Requires an organizer JWT.

```json
{
  "title": "Web Development Workshop",
  "description": "A practical web development workshop.",
  "category": "Technology",
  "date": "2027-01-15T10:00:00",
  "location": "Chattogram",
  "total_seats": 100,
  "price": 500
}
```

### Book Tickets

**POST** `/api/v1/bookings`

Requires authentication.

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

### Cancel a Booking

**PATCH** `/api/v1/bookings/1/cancel`

Requires authentication and booking ownership.

---

## Standard API Response Format

### Successful Response

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "tickets_booked": 2,
    "total_price": "1000.00",
    "status": "confirmed"
  }
}
```

### Error Response

```json
{
  "success": false,
  "message": "Not enough seats available."
}
```

The API uses appropriate HTTP status codes, including:

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Bad request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Resource not found |
| 409 | Conflict |
| 500 | Internal server error |

---

## Transaction Management

One important part of EventHive is maintaining data consistency during ticket booking and cancellation.

The booking process uses PostgreSQL transactions:

1. Begin a transaction.
2. Lock the selected event row using `SELECT FOR UPDATE`.
3. Verify event availability and booking permissions.
4. Decrease available seats.
5. Insert the booking record.
6. Commit the transaction.

If an operation fails, the transaction is rolled back.

The cancellation process also uses transactions to update the booking status and restore available seats together.

This helps prevent inconsistent booking records and overselling when multiple users attempt to book tickets simultaneously.

---

## Testing

The API has been manually tested using Postman and browser requests.

Verified scenarios include:

- Successful user authentication.
- Invalid JWT handling.
- Role-based access restrictions.
- Event creation, retrieval, updating, and deletion.
- Event searching.
- Successful ticket booking.
- Insufficient seat validation.
- Preventing organizers from booking their own events.
- Retrieving personal bookings.
- Successful booking cancellation.
- Restoring available seats after cancellation.
- Preventing duplicate cancellations.
- Preventing users from cancelling another user's booking.
- Handling nonexistent events and bookings.

TypeScript compilation was also checked using:

```bash
npx tsc --noEmit
```

---

<!-- ## Interview Videos -->

<!-- - Both interview videos are available in the following Google Drive folder: -->
<!-- https://drive.google.com/drive/u/0/folders/14J5GAJB9DtW45I1s1woizVPZVnfcRxmt -->

## 👨‍💻 Author

**Abdur Rob**

Full-Stack Web Developer | Backend Development

- GitHub: https://github.com/Abdurrobr34l
- Portfolio: https://abdurrob.netlify.app
- LinkedIn: https://www.linkedin.com/in/abdurrobr34l/

---

## 📄 License

This project was developed as a learning and backend development assignment.