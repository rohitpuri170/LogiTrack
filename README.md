# LogiTrack — Logistics & Shipment Tracking Platform

A full-stack logistics management platform built with a Spring Boot REST API and a React dashboard, featuring JWT authentication and role-based access control for administrators, customers, and delivery agents.

> Verification status: Backend `mvn clean test` completed successfully with 40 tests passing. Frontend production build completed successfully. Admin, Customer, and Delivery Agent workflows have been tested locally.

## Features

| Area | What it does |
|---|---|
| Authentication | Register, login with JWT, session restoration, change password, profile management |
| Roles | Admin, Customer, and Delivery Agent with backend-enforced authorization |
| Shipments | Shipment management, unique tracking numbers, search, status filtering |
| Tracking | Public tracking page, shipment progress, event timeline |
| Status workflow | Validated status transitions, shipment history, notifications |
| Customers | Customer management and shipment history |
| Deliveries & Agents | Assign delivery agents, view assigned deliveries, update delivery status |
| Warehouses | Warehouse management and capacity information |
| Users & Roles | User management, role updates, activation/deactivation, password reset |
| Dashboard & Reports | Shipment statistics, delivery performance, monthly activity, CSV export |
| Notifications | In-app notifications and unread notification indicators |
| Settings | Profile management and password changes |

## Roles & Permissions

| Functionality | Admin | Customer | Delivery Agent |
|---|---|---|---|
| View shipments | All | Own shipments | — |
| Create, edit and delete shipments | Yes | No | No |
| Manage delivery assignments | Yes | No | No |
| View deliveries | All | No | Assigned only |
| Update delivery status | Yes | No | Assigned deliveries |
| Manage customers and users | Yes | No | No |
| Manage warehouses | Yes | No | No |
| View reports | Yes | No | No |
| Public shipment tracking | Yes | Yes | Yes |
| Profile and password management | Yes | Yes | Yes |

## Tech Stack

### Backend
- Java 24
- Spring Boot 3.5
- Spring Security
- JWT Authentication (jjwt)
- Spring Data JPA
- Hibernate
- PostgreSQL
- Bean Validation
- Maven
- JUnit 5, Mockito and MockMvc

### Frontend
- React 19
- JavaScript
- Vite
- Tailwind CSS 4
- React Router
- Axios
- React Hook Form
- Recharts
- Lucide Icons
- Sonner
- Vitest and Testing Library

## Project Structure

```text
LogiTrack/
│
├── backend/
│   ├── src/
│   ├── pom.xml
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── docs/
│   └── API.md
│
└── README.md
```

### Backend Architecture

The backend follows a layered architecture:

```text
Controller
    ↓
Service
    ↓
Repository
    ↓
Entity
```

Additional packages include DTOs, security, configuration, and exception handling.

## Prerequisites (Windows)

- JDK 24
- Maven 3.9+
- PostgreSQL
- Node.js 20+
- npm

Verify installations:

```powershell
java -version
mvn -v
node -v
npm -v
```

## 1. Clone the Repository

```powershell
git clone YOUR_REPOSITORY_URL
cd LogiTrack
```

Replace `YOUR_REPOSITORY_URL` with the actual repository URL after publishing the project.

## 2. Database Setup

Create the PostgreSQL database:

```sql
CREATE DATABASE logistics_db;
```

The application uses PostgreSQL for persistent storage.

Hibernate is configured with `ddl-auto=update` for local development.

## 3. Backend Configuration

The backend uses environment variables for sensitive configuration.

Configure these variables in PowerShell before starting the backend:

```powershell
$env:LOGITRACK_DB_PASSWORD = "your-postgres-password"
$env:LOGITRACK_JWT_SECRET = "your-random-secret"
$env:LOGITRACK_ADMIN_PASSWORD = "your-admin-password"
```

Use a randomly generated JWT secret of at least 32 bytes.

The corresponding configuration is maintained in:

`backend/src/main/resources/application.properties`

**Important:** Never commit real passwords, JWT secrets, database credentials, or other sensitive configuration values.

## 4. Run the Backend

Open PowerShell:

```powershell
cd backend
mvn spring-boot:run
```

Backend API:

`http://localhost:8081`

Swagger UI:

`http://localhost:8081/swagger-ui/index.html`

## 5. Run the Frontend

Open another PowerShell terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend:

`http://localhost:5173`

Sign in with the configured administrator account or register a customer account.

## 6. Testing

### Backend Tests

```powershell
cd backend
mvn clean test
```

**Verified result:**
- 40 tests passed
- 0 failures
- 0 errors

### Frontend Production Build

```powershell
cd frontend
npm run build
```

**Verified result:** Production build completed successfully.

## Security

- JWT-based authentication.
- BCrypt password hashing.
- Stateless Spring Security configuration.
- Role-based authorization enforced on backend endpoints.
- Customer shipment access restricted by ownership.
- Delivery Agent access restricted to assigned deliveries.
- User roles and account status loaded from the database during authentication.
- Environment-based configuration for sensitive credentials.
- CORS configured for the local frontend origin.
- Public tracking exposes limited shipment information.

### Security Considerations

- JWT tokens are stored in browser localStorage. This is convenient but makes tokens accessible to JavaScript, so XSS protection is important.
- Login rate limiting and refresh-token support are potential future improvements.
- Database migrations should be introduced before production deployment.
- Production deployment should use HTTPS and appropriately restricted CORS settings.

## Project Status

**Core development and local verification completed.**

| Verification | Result |
|---|---|
| Backend clean test | 40 tests passed |
| Frontend production build | Successful |
| Admin workflows | Tested |
| Customer workflows | Tested |
| Delivery Agent workflows | Tested |
| Role-based access restrictions | Tested |

## Screenshots

### Admin Dashboard

![LogiTrack Admin Dashboard](docs/screenshots/dashboard.png)


### Shipments Management

![LogiTrack Shipments Management](docs/screenshots/shipments.png)


### Shipment Tracking

![LogiTrack Shipment Tracking](docs/screenshots/tracking.png)


### Deliveries Management

![LogiTrack Deliveries Management](docs/screenshots/deliveries.png)

## Author

**Rohit Puri**

Java Software Engineer

*LogiTrack — A full-stack logistics and shipment tracking platform.*