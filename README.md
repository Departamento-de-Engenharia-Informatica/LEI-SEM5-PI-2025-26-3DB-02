# Project for Autoridad Portuaria Bahía de Algeciras (APBA) – Smart Port Management System

Repository for Integrative Project LEI - ISEP 5.Semester - Class 3DB - G02

---

## 1. Description of the Project

### Project for Integrative Project LEI-ISEP 5.Semester

This project is part of the Integrative Project for the fifth semester of the 2025/2026 academic year in the Degree in Informatics Engineering (LEI) at the Instituto Superior de Engenharia do Porto (ISEP).

The **Autoridad Portuaria Bahía de Algeciras (APBA)** is one of the largest ports in Europe, located in southern Spain, with a strategic position connecting Mediterranean and Atlantic routes. It manages cargo, logistics, and shipping operations at an international scale.

This project aims to design and implement a Smart Port Management System that supports sustainable and intelligent port operations, enabling:

- Vessel registration and visit scheduling.
- Dock, storage area, and cargo management.
- Shipping agent and representative registration.
- Review and approval of Vessel Visit Notifications.
- Logistics operations: resource and staff allocation, qualification management.

The system is modular and web-based, providing REST APIs for backend management and visualization tools for port operations monitoring.

---

## 2. Planning and Technical Documentation

[Planning and Technical Documentation](docs/README.md)

---

## 3. Database Configuration

The API supports **PostgreSQL** (primary) and **MySQL** (fallback) through Entity Framework Core.  
Provider selection is automatic or configurable (see below).

### 3.1. Connection Strings

Provide both connections for safe fallback:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=apba;Username=postgres;Password=postgres",
    "UserContext": "Server=localhost;Port=3306;Database=apba_port;User=root;Password=password;TreatTinyAsBoolean=false;Allow User Variables=true;"
  }
}
```

**Tip**: you can also set it via environment variable:

```bash
# Linux/macOS
export ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=apba;Username=postgres;Password=postgres"
export ConnectionStrings__UserContext="Server=localhost;Port=3306;Database=apba_port;User=root;Password=password"

# Windows PowerShell
$env:ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=apba;Username=postgres;Password=postgres"
$env:ConnectionStrings__UserContext="Server=localhost;Port=3306;Database=apba_port;User=root;Password=password"
```

### 3.2. Provider Selection Logic

There are two contexts for provider selection:

#### Design-time (migrations)

Handled by **`APBA_PortManagementDbContextFactory`**:

1. Probes **PostgreSQL** by connecting to the database `postgres`.
2. If successful → uses **PostgreSQL** (`DefaultConnection`).
3. If connection fails → **falls back to MySQL** (`UserContext`).

Example console output:

```bash
[EF][DesignTime] Probing PostgreSQL server (db='postgres')...
[EF][DesignTime] PostgreSQL probe succeeded.
[EF][DesignTime] Using PostgreSQL provider (DefaultConnection).
```

or

```bash
[EF][DesignTime] PostgreSQL unavailable: falling back to MySQL (UserContext).
```

#### ⚙️ Runtime (application startup)

Defined in **`Startup.cs`** → `ConfigureDbContext(IServiceCollection services)`

Supports the configuration key **`EFCore:Provider`**:

| Value              | Behavior                                                            |
|--------------------|---------------------------------------------------------------------|
| `PostgreSql`       | Forces **PostgreSQL**                                               |
| `MySql`            | Forces **MySQL**                                                    |
| `Sqlite`           | Uses **SQLite** (for testing)                                       |
| `Auto` *(default)* | Tries **PostgreSQL** first → falls back to **MySQL** if unavailable |

You can override it at runtime using an environment variable:

```bash
$env:EFCore__Provider="MySql"
```

### 3.3. Creating Databases Manually

*PostgreSQL*

```sql
CREATE DATABASE apba;
```

*MySql*
```sql
CREATE DATABASE IF NOT EXISTS apba_port
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
```

### 3.4. EF Core Migrations

#### 🧱 Basic Commands

```bash
dotnet ef migrations add InitialCreate -s APBA_PortManagementAPI -p APBA_PortManagementAPI
dotnet ef database update -s APBA_PortManagementAPI -p APBA_PortManagementAPI
```

#### 🎯 Force Provider Explicitly

```PostgreSQL
dotnet ef migrations add InitialCreate -- --EFCore:Provider=PostgreSql
dotnet ef database update -- --EFCore:Provider=PostgreSql
```

```MySQL
dotnet ef migrations add InitialCreate -- --EFCore:Provider=MySql
dotnet ef database update -- --EFCore:Provider=MySql
```
    
✅ Tip: Keep both steps (add + update) consistent.
If PostgreSQL becomes unavailable mid-operation, EF will automatically fall back to MySQL.

---

## 4. Running the Project

This project consists of **multiple modules** (e.g., backend API, frontend, orchestration scripts).  
Each module has its own folder and corresponding `README.md` with detailed setup instructions.

To run the full system, start by navigating to each project folder:

```bash
cd Backend     # Backend REST API (C# .NET 8)
cd Frontend    # Web Frontend (e.g., React/Angular)
```

Then, follow the instructions in each project’s local `README.md`:

- 🛠️ **Backend API (`APBA_PortManagementAPI`)**  
  → see [`Backend/README.md`](Backend/README.md)

- 💻 **Frontend Application**  
  → see [`Frontend/web/README.md`](Frontend/web/README.md)

Each README includes step-by-step setup, dependencies, and run instructions (e.g., database migration, API setup, `npm install`, environment configuration).

---

### ⚡ Short Version (Backend)

```bash
cd backend/APBA_PortManagementAPI
dotnet restore
dotnet ef database update
dotnet run
```

### ⚡ Short Version (Frontend)

```bash
cd frontend/APBA_PortManagementFrontend
npm install
npm start
```

> 📌 **Important:** Make sure the backend is up and running (default: `https://localhost:5263`) before launching the frontend.

For advanced usage (e.g., environment variables, migrations, Docker), refer to the detailed `README.md` in each module.
