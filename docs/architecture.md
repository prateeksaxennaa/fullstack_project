# System Architecture — TechNova Payroll & HR Management System

## Overview
The application follows a decoupled **3-tier MERN architecture**:
1. **Presentation Layer (React 18 + Vite, `:5173`)**: Single-page application using `AuthContext` for session state, `SocketContext` for one reusable authenticated Socket.IO connection, `ProtectedRoute` for role-based guards, React Router (`BrowserRouter`, `useParams`, `useNavigate`), and Axios (`withCredentials: true` + `X-CSRF-Token` interceptor).
2. **Application Layer (Node.js + Express + Socket.IO, `:5001`)**: `http.createServer(app)` hosts both REST endpoints and Socket.IO. Security stack includes `helmet()`, credentialed `cors()`, `express.json({ limit: '50kb' })`, `cookieParser()`, `sanitizeInput`, `verifyCsrf`, `express-rate-limit` (`loginLimiter`, `registerLimiter`), JWT cookie verification (`protect`, `adminOnly`), `express-validator`, `node-cache` directory caching, and centralized `errorHandler`.
3. **Data Layer (MongoDB + Mongoose)**: Five collections (`users`, `attendances`, `leaves`, `payrolls`, `counters`) using `ObjectId` references, atomic `$inc` counters, and unique compound indexes.

---

## Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Frontend (React 18 + Vite :5173)"]
        UI["Pages: Login, Register, Admin (6) & Employee (4) Portals"]
        Ctx["AuthContext + SocketContext"]
        Axios["Axios Instance (withCredentials + X-CSRF-Token)"]
        WSClient["socket.io-client (Cookie Auth)"]
        UI --> Ctx
        Ctx --> Axios
        Ctx --> WSClient
    end

    subgraph Server["Backend (Express.js + Socket.IO on Node.js :5001)"]
        Sec["Helmet + CORS + Body Limit + cookieParser + sanitizeInput + verifyCsrf"]
        RL["Rate Limiters (loginLimiter / registerLimiter)"]
        MW["Auth Middleware (protect & adminOnly)"]
        Val["express-validator"]
        Ctrl["Controllers (Auth, Employee, Attendance, Leave, Payroll, Health)"]
        Cache["node-cache (Employee Directory)"]
        WSServer["Socket.IO Server (Private user:<id> & role:admin rooms)"]
        Err["Centralized Error Handler (400/401/403/404/409/429/500)"]

        Sec --> RL --> Val --> Ctrl
        Sec --> MW --> Val --> Ctrl
        Ctrl <--> Cache
        Ctrl --> WSServer
        Ctrl --> Err
    end

    subgraph DB["MongoDB / MongoDB Atlas"]
        U[(users)]
        A[(attendances)]
        L[(leaves)]
        P[(payrolls)]
        C[(counters)]
    end

    Axios -- "JSON + HttpOnly JWT & CSRF Cookies" --> Sec
    WSClient <-- "WebSocket Events (leave:updated, payroll:generated, leave:created)" --> WSServer
    Ctrl <--> U
    Ctrl <--> A
    Ctrl <--> L
    Ctrl <--> P
    Ctrl <--> C
```

---

## REST vs WebSocket Communication
- **REST APIs (HTTP)**: Request-response pattern used as the source of truth for all CRUD operations, auth, validation, and database persistence.
- **Socket.IO (WebSockets)**: Persistent bidirectional channel used solely to push lightweight real-time notifications (`leave:updated`, `payroll:generated`, `leave:created`) after MongoDB writes succeed, prompting the client UI to display a banner and refresh data cleanly.
