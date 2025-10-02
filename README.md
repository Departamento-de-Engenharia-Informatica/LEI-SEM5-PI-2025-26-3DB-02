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

The system will be modular and web-based, providing REST APIs for backend management and visualization tools for port operations monitoring.

---

## 2. Planning and Technical Documentation

[Planning and Technical Documentation](docs/README.md)

---

## 3. Requirements to Run the Project (C# / .NET)

To run this project locally, you need to have the following tools and dependencies installed:

### ✅ Prerequisites

- **.NET SDK 9.0 (or higher)**  
  Download from: [https://dotnet.microsoft.com/download](https://dotnet.microsoft.com/download)

- **C# Compiler** (included with the .NET SDK)

- **IDE / Code Editor (optional but recommended):**
    - [Rider](https://www.jetbrains.com/rider/)
    - [Visual Studio Code](https://code.visualstudio.com/) with the *C# Dev Kit* extension

- **Git** (to clone and manage the repository)  
  [https://git-scm.com/downloads](https://git-scm.com/downloads)

### 📦 Restore Dependencies

After cloning the repository, restore NuGet packages:

```bash
dotnet restore
```

### 🛠️ Build the Project

Compile the solution:

```bash
dotnet build
```

▶️ Run the Application
Run the backend API:

```bash
dotnet run --project APBA_PortManagementAPI
```

By default, the API will start on:

https://localhost:5263

http://localhost:7096

🧪 Run Tests (optional)
If the project contains unit tests:

```bash
dotnet test
```

💡 Tip
Make sure you have the correct .NET SDK version installed. Check with:

```bash
dotnet --version
````