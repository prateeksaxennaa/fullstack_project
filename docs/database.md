# Database Design — TechNova Payroll & HR Management System

## Collections Overview
The system uses **four core HR collections** plus **one atomic sequence counter collection** managed via Mongoose schemas:

1. **`users` (`User`)**: Stores `admin` and `employee` accounts, sequential `employeeId`, job metadata, salary structure (`basicSalary`, `hra`, `otherAllowance`), and soft-activation status (`isActive`).
2. **`attendances` (`Attendance`)**: Stores one daily check-in/check-out document per employee per `Asia/Kolkata` calendar date (`YYYY-MM-DD`).
3. **`leaves` (`Leave`)**: Stores leave requests (`startDate`, `endDate`, backend-calculated `days`, `status`: `pending | approved | rejected | cancelled`, `reviewedBy`, `reviewedAt`).
4. **`payrolls` (`Payroll`)**: Stores immutable monthly salary calculation snapshots (`employeeName`, `employeeDepartment`, `employeeDesignation`, earnings, unpaid leave deduction, `netSalary` `>= 0`, `createdBy`).
5. **`counters` (`Counter`)**: Stores atomic sequence counters (`_id: 'employeeId'`, `seq`) incremented via `findOneAndUpdate(..., { $inc: { seq: 1 } })` to prevent duplicate `EMPxxx` IDs under concurrent writes.

---

## Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ ATTENDANCE : "has daily"
    USERS ||--o{ LEAVES : "submits"
    USERS ||--o{ LEAVES : "reviews"
    USERS ||--o{ PAYROLL : "receives"
    USERS ||--o{ PAYROLL : "creates"

    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role "admin | employee"
        string employeeId UK "e.g. EMP001"
        string department
        string designation
        date joiningDate
        number basicSalary
        number hra
        number otherAllowance
        boolean isActive
        date createdAt
        date updatedAt
    }

    ATTENDANCE {
        ObjectId _id PK
        ObjectId employeeId FK
        string date "YYYY-MM-DD (Asia/Kolkata)"
        date checkIn
        date checkOut
        date createdAt
        date updatedAt
    }

    LEAVES {
        ObjectId _id PK
        ObjectId employeeId FK
        string leaveType "Casual | Sick | Paid | Unpaid"
        string startDate "YYYY-MM-DD"
        string endDate "YYYY-MM-DD"
        number days
        string reason
        string status "pending | approved | rejected | cancelled"
        ObjectId reviewedBy FK
        date reviewedAt
        date createdAt
        date updatedAt
    }

    PAYROLL {
        ObjectId _id PK
        ObjectId employeeId FK
        string employeeName "Snapshot"
        string employeeDepartment "Snapshot"
        string employeeDesignation "Snapshot"
        number month "1-12"
        number year
        number basicSalary "Snapshot"
        number hra "Snapshot"
        number otherAllowance "Snapshot"
        number bonus
        number workingDays
        number unpaidLeaveDays
        number unpaidLeaveDeduction
        number otherDeductions
        number grossSalary
        number netSalary "min 0"
        ObjectId createdBy FK
        date createdAt
        date updatedAt
    }

    COUNTERS {
        string _id PK "employeeId"
        number seq
    }
```

---

## Indexes & Domain Integrity Restrictions
- **`users`**: Unique indexes on `email` and `employeeId`. Soft deactivation (`isActive: false`) preserves historical references; hard deletes are intentionally omitted.
- **`attendances`**: Unique compound index `{ employeeId: 1, date: 1 }` prevents duplicate daily check-ins. Employees cannot edit or delete past attendance logs.
- **`leaves`**: Compound indexes `{ employeeId: 1, status: 1 }` and `{ status: 1, createdAt: -1 }` speed employee balance lookups and Admin review queues. Only `pending` leaves can be cancelled or reviewed.
- **`payrolls`**: Unique compound index `{ employeeId: 1, month: 1, year: 1 }` prevents duplicate monthly payroll runs. Snapshots are immutable once generated to preserve audit integrity.
