# Database Design — TechNova Payroll & HR Management System

## Collections Overview
The system uses **four MongoDB collections** managed via Mongoose schemas:

1. **Users (`users`)**: Stores both `admin` and `employee` accounts, job info, current salary structure (`basicSalary`, `hra`, `otherAllowance`), and soft-deactivation flag (`isActive`).
2. **Attendance (`attendances`)**: Stores one check-in/check-out document per employee per `Asia/Kolkata` calendar date (`YYYY-MM-DD`).
3. **Leaves (`leaves`)**: Stores leave requests (`startDate`, `endDate`, backend-calculated `days`, `status`, `reviewedBy`, `reviewedAt`).
4. **Payroll (`payrolls`)**: Stores immutable monthly salary calculation snapshots (`employeeName`, `employeeDepartment`, `employeeDesignation`, earnings, unpaid leave deduction, net pay, `createdBy`).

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
        string status "pending | approved | rejected"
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
        number netSalary
        ObjectId createdBy FK
        date createdAt
        date updatedAt
    }
```

---

## Indexes & Data Integrity Rules
- **`Users`**: Unique indexes on `email` and `employeeId`. Deactivation sets `isActive: false` instead of deleting the user so all historical references remain intact.
- **`Attendance`**: Unique compound index `{ employeeId: 1, date: 1 }` prevents duplicate check-ins on the same day.
- **`Payroll`**: Unique compound index `{ employeeId: 1, month: 1, year: 1 }` prevents duplicate monthly payroll generation. Snapshot fields ensure editing an employee's current salary or department never alters historical payslips.
