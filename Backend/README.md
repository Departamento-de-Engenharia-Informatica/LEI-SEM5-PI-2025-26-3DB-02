# ⚙️ Backend (.NET) — LEI-SEM5-PI-2025-26-3DB-02

This is the **.NET Backend API** for the Smart Port Management System  
(LEI-SEM5-PI 2025/2026 – Class 3DB-G02).

It exposes **RESTful endpoints** for port operations and connects to the Angular frontend.

---

## ⚙️ Environment Setup

### 1️⃣ Install .NET SDK

Recommended: **.NET SDK 9.0** (compatible with 8.0).  
Download: https://dotnet.microsoft.com/download

Verify installation:

```bash
dotnet --version
```

### ✅ Expected Output (examples):

```bash
9.0.x
# or
8.0.x
```

### 2️⃣ Clone and Restore Dependencies

```bash
git clone <repo-url>
cd APBA_PortManagementAPI
dotnet restore
```

### 3️⃣ Database Configuration

The API supports **PostgreSQL** (primary) and **MySQL** (as fallback).  
Define **both** connection strings for automatic failover.

#### Example `appsettings.Development.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Port=5432;Database=apba;Username=postgres;Password=postgres",
    "UserContext": "Server=localhost;Port=3306;Database=apba_port;User=root;Password=password;TreatTinyAsBoolean=false;Allow User Variables=true;"
  },
  "EFCore": {
    "Provider": "Auto"
  }
}
```

#### 🔐 Configure via Environment Variables

```bash
# Linux/macOS
export ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=apba;Username=postgres;Password=postgres"
export ConnectionStrings__UserContext="Server=localhost;Port=3306;Database=apba_port;User=root;Password=password"
export EFCore__Provider="Auto"    # PostgreSql | MySql | Sqlite | Auto
```

```bash
# Windows PowerShell
$env:ConnectionStrings__DefaultConnection="Host=localhost;Port=5432;Database=apba;Username=postgres;Password=postgres"
$env:ConnectionStrings__UserContext="Server=localhost;Port=3306;Database=apba_port;User=root;Password=password"
$env:EFCore__Provider="Auto"
```

### Database Migrations (EF Core)

At design time, the `APBA_PortManagementDbContextFactory`:

- ✅ Probes **PostgreSQL**
- 🔄 Falls back to **MySQL** if unreachable

#### Basic Commands

```bash
dotnet ef migrations add InitialCreate -s APBA_PortManagementAPI -p APBA_PortManagementAPI
dotnet ef database update -s APBA_PortManagementAPI -p APBA_PortManagementAPI
```

### Force a Specific Provider

```bash
# PostgreSQL
dotnet ef migrations add InitialCreate -- --EFCore:Provider=PostgreSql
dotnet ef database update -- --EFCore:Provider=PostgreSql
```

```bash
# MySQL
dotnet ef migrations add InitialCreate -- --EFCore:Provider=MySql
dotnet ef database update -- --EFCore:Provider=MySql
```

### Create Databases Manually (Optional)

```sql
-- PostgreSQL
CREATE DATABASE apba;
```

```mysql
-- MySQL
CREATE DATABASE IF NOT EXISTS apba_port
CHARACTER SET utf8mb4
COLLATE utf8mb4_0900_ai_ci;
```

### ▶️ Run the API

#### 1️⃣ Normal Development Mode

```bash
dotnet run
```

### 🌐 Default URLs

- **Swagger UI** → <https://localhost:5263/swagger>
- **HTTP** → <http://localhost:7096>
- **ReDoc** (if enabled) → <https://localhost:5263/redoc>

---

### 2️⃣ Bootstrap Mode (Seed Data)

Use the `--` separator to pass application arguments:

```bash
dotnet run --project APBA_PortManagementAPI.csproj -- --bootstrap --bootstrap-profile=dev
```

- `--bootstrap` → runs data seeding and exits  
- `--bootstrap-profile=<default|dev|demo|...>` → selects the seed dataset  

#### Alternative:

```bash
dotnet bin/Debug/net8.0/APBA_PortManagementAPI.dll --bootstrap --bootstrap-profile=dev
```

#### Or configure via `launchSettings.json`:

```json
"commandLineArgs": "--bootstrap --bootstrap-profile=dev"
```

---

### 🧪 Run Tests

```bash
dotnet test Tests/Tests.csproj
# or
dotnet test APBAPortManagementAPI.sln
# or
cd Tests && dotnet test
```

### 🔧 Developer Scripts (PowerShell)

Located in the `Scripts/` folder:

- `run-app.ps1` → cleans, builds, runs tests, and starts the API (dev mode)
- `reset-db.ps1` → removes migrations & `bin/obj`, recreates `InitialCreate`, drops & rebuilds the DB

#### Examples:

```powershell
./Scripts/run-app.ps1
./Scripts/reset-db.ps1
```

> ⚠️ **Warning:** `reset-db.ps1` will wipe your database completely — use with caution.

---

### 💡 Developer Notes

- **Target Framework:** `net8.0`
- **Database Provider:** configurable via `EFCore:Provider` (`PostgreSql`, `MySql`, `Sqlite`, `Auto`)
- **API Documentation:** supports Swagger and ReDoc
- Includes **Bootstrap Orchestrator** with multiple profiles (`default`, `dev`, `demo`, …)

---

### 🧠 TL;DR (Quick Start)

```bash
# 1) Restore & build
dotnet restore && dotnet build

# 2) Configure DBs via appsettings or environment variables

# 3) Run migrations
dotnet ef database update -s APBA_PortManagementAPI -p APBA_PortManagementAPI

# 4) (Optional) Seed data
dotnet run --project APBA_PortManagementAPI.csproj -- --bootstrap --bootstrap-profile=dev

# 5) Start the API
dotnet run
```