# System Architecture — TechNova Payroll & HR Management System

## Overview
The application follows a decoupled **3-tier MERN architecture**:
1. **Presentation Layer (React + Vite)**: Single-page application using React Context API (`AuthContext`) for session state, `ProtectedRoute` for role-based navigation guards, and Axios (`withCredentials: true`) for API calls.
2. **Application Layer (Node.js + Express)**: Modular routes, `express-validator` input validation, `helmet` + CORS security headers, `express-rate-limit` on login, JWT HTTP-only cookie verification (`protect`, `adminOnly`), `node-cache` for employee directory caching, and centralized error handling.
3. **Data Layer (MongoDB + Mongoose)**: Four collections (`Users`, `Attendance`, `Leaves`, `Payroll`) connected via `ObjectId` references and protected by unique compound indexes.

---

## Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Frontend (React + Vite)"]
        UI["Pages: Login, Register, Admin & Employee Portals"]
        Ctx["AuthContext (Context API)"]
        Axios["Axios Instance (withCredentials: true)"]
        UI --> Ctx --> Axios
    end

    subgraph Server["Backend (Express.js on Node.js)"]
        Sec["Helmet + CORS + cookieParser"]
        RL["loginLimiter (express-rate-limit)"]
        MW["Auth Middleware (protect & adminOnly)"]
        Val["express-validator"]
        Ctrl["Controllers (Auth, Employee, Attendance, Leave, Payroll)"]
        Cache["node-cache (Employee Directory)"]
        Err["Centralized Error Handler"]

        Sec --> RL --> Val --> Ctrl
        Sec --> MW --> Val --> Ctrl
        Ctrl <--> Cache
        Ctrl --> Err
    end

    subgraph DB["MongoDB / MongoDB Atlas"]
        U[(Users)]
        A[(Attendance)]
        L[(Leaves)]
        P[(Payroll)]
    end

    Axios -- "JSON + HTTP-Only JWT Cookie" --> Sec
    Ctrl <--> U
    Ctrl <--> A
    Ctrl <--> L
    Ctrl <--> P
```

---

## Request Lifecycle
1. User submits a form on the React frontend (validated on the client first).
2. Axios sends the request with `withCredentials: true` so the browser automatically includes the HTTP-only `token` cookie.
3. Express runs `helmet()`, `cors()`, `express.json()`, and `cookieParser()`.
4. Protected routes run `protect` (verifies JWT cookie and loads `req.user` without password) and Admin routes run `adminOnly` (`403` if not `'admin'`).
5. `express-validator` validates request bodies/queries.
6. The controller executes business logic (reading/writing MongoDB or checking `node-cache`) and returns JSON, or passes errors to `errorHandler`.
