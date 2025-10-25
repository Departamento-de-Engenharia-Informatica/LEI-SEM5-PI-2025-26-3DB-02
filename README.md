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

## 3. Requirements to Run the Project (C# / .NET)

### ✅ Prerequisites

- **.NET SDK 9.0 (or higher)**  
  Download: https://dotnet.microsoft.com/download
- **IDE / Editor (optional):** Rider, Visual Studio, or VS Code (+ C# Dev Kit)
- **Git**  
  https://git-scm.com/downloads
- **MySQL 8.x** (local instance)

### 📦 Restore Dependencies

```bash
dotnet restore
```

### 🛠️ Build

```bash
dotnet build
```

---

## 4. Database Configuration

The API supports **PostgreSQL** (primary) and **MySQL** (fallback) through Entity Framework Core.  
Provider selection is automatic or configurable (see below).

### 4.1. Connection Strings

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

### 4.2. Provider Selection Logic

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

### 4.3. Creating Databases Manually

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

### 4.4. EF Core Migrations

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

## 5. Running the API

### 5.1. Automated Scripts (PowerShell)

To simplify starting the API, cleaning build folders, and running bootstrap tasks, you can use PowerShell scripts included in the project root:

- **`run-app.ps1`** – cleans, builds, tests, and runs the API in development mode.
- **`reset-db.ps1`** – deletes old migrations (Migrations/ folder), recreates migration (InitialCreate), drops the existing database and updates the database with the new migration.database.

### Example: Run the full development environment

```powershell
# Clean, build, test, bootstrap, and start the API
./Scripts/run-app.ps1
```

### Example: Reset the database (use carefully)
```powershell
# Delete migrations, bin/obj folders, recreate EF migrations, drop and update DB
./Scripts/reset-db.ps1
```

**Warning**: This script permanently deletes all database data.
Ideal for a clean rebuild during development.

### 5.2. ▶️ Run (normal)

```bash
dotnet run
```

- By default, the API starts at:

    - https://localhost:5263

    - http://localhost:7096

### 5.3. Run with Bootstrap (seed on demand)

The project includes a Bootstrap Orchestrator that inserts baseline data (vessel types, docks, storage areas, vessel visits) idempotently (only once per profile).

When using `dotnet run`, you must separate the CLI args from your app’s args with `--`.

```bash
dotnet run -- --bootstrap --bootstrap-profile=dev
```

- `--bootstrap` runs the bootstrap mode (does not start the API; inserts data and exits).

- `--bootstrap-profile=dev` selects the bootstrap profile (e.g., `default`, `dev`, `demo`, …).

You should see console output like:

```sql
🚀 Starting BOOTSTRAP
   Profile : dev
   Time    : 2025-10-15 12:34:56Z
▶ Running bootstrapper 'v1.1_VesselTypeCatalogBootstrap' (profile 'dev')...
✔ Finished 'v1.1_VesselTypeCatalogBootstrap' in 00:00:00.1200000.
▶ Running bootstrapper 'v1.3_DockBootstrap' (profile 'dev')...
✔ Finished 'v1.3_DockBootstrap' in 00:00:00.0400000.
…
✅ Bootstrap completed successfully.
ℹ️  Application will now exit (bootstrap mode).
```

### 5.4. Running without the -- separator (alternatives)

Run the **DLL** directly:

```bash
dotnet bin/Debug/net8.0/APBA_PortManagementAPI.dll --bootstrap --bootstrap-profile=dev
```

Configure `launchSettings.json` (or Rider / VS profile):

```c#
"commandLineArgs": "--bootstrap --bootstrap-profile=dev"
```

---

## 6. 🧪 To run the Tests:

```bash
dotnet test Tests\Tests.csproj
````

```bash
dotnet test APBAPortManagementAPI.sln
````

```bash
cd Tests
dotnet test
````

---

## 7. Troubleshooting

**MySQL connection fails**

- Check `appsettings*.json` and that MySQL is running on `localhost:3306` with `User: root` and `Password: password`.

Test in the terminal:

```mysql
mysql -uroot -ppassword -h127.0.0.1 -P3306
```

Insert the command:

```bash
dotnet run (ignores your args)
```

Use the separator `--`:

```bash
dotnet run -- --bootstrap --bootstrap-profile=dev
```

---

## 8. Useful Commands

### Restore + Build + Run

```bash
dotnet restore && dotnet build && dotnet run
```

### Run (no build)

```bash
dotnet run --no-build
```

### Run Bootstrap (dev profile)

```bash
dotnet run -- --bootstrap --bootstrap-profile=dev
```

### EF Core

```bash
dotnet ef database update
```

```bash
dotnet ef migrations add SomeChange
```