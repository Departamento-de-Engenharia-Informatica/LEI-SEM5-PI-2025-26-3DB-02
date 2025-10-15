# US 2.2.13 – As a Logistics Operator, I want to register and manage qualifications (create, update), so that staff members and resources can be consistently associated with the correct skills and certifications required for port operations.

## 1. Context

This user story introduces Qualification Management to the APBA Smart Port system, following DDD (Domain-Driven Design).
A Qualification represents a required skill/certification (e.g., “STS Crane Operator”, “Truck Driver”) that 
can be assigned to Operational Staff and Resources.
The scope covers create, update, and query (search/filter) of qualifications. Deletion/deactivation is out of scope for this US.

### 1.1 List of issues
 
#### Analysis:
- Identify core concept Qualification (Aggregate Root).
- Confirm invariants: unique code/ID (we model as `StringId<Qualification>`) and non-empty `Description`.
- Ensure search & filter by code or name/description.

### Design:

- Define `Qualification` aggregate (ID + Description).
- Define repository port `IQualificationRepository`.
- Define application service `QualificationService` for create/update/query.
- Confirm dependencies with Operational Staff and Resource contexts: assignment requires the qualification to exist.

### Implement:
- Implement `Qualification` entity (Aggregate Root) with validation.
- Implement DTOs: `CreatingQualificationDto`, `QualificationDto`.
- Implement repository (`QualificationRepository`, EF Core).
- Implement application service (`QualificationService`) and controller (`QualificationController`).
- Implement EF Type Configuration (`QualificationEntityTypeConfiguration`).

### Test:
- Unit tests for entity invariants and service behavior (create/update/search). 
- Repository integration tests (search by code/name).

## 2. Requirements

The system must allow logistics operators to manage qualifications effectively.

**US 2.2.13** – As a Logistics Operator, I want to register and manage qualifications (create, update), 
so that staff members and resources can be consistently associated with the correct skills and certifications required for port operations.

**Acceptance Criteria:**

- US 2.2.13.1 – Each qualification has a unique code and a descriptive name (e.g., “STS Crane Operator”, “Truck Driver”).
- US 2.2.13.2 - Qualifications are searchable and filterable by code or name.
- US 2.2.13.3 – A qualification must exist before it can be assigned to staff members or resources.

**Dependencies/References:**

- **Operational Staff Aggregate**: staff may only be assigned qualifications that exist.
- **Resource Aggregate**: resources may only require qualifications that exist.

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities / Aggregates:**
- **Qualification** – Entity representing staff skills and certifications.

**DTOs**
- CreatingQualificationDto
- QualificationDto


**Relationships:**
- `OperationalStaff` has zero or more `Qualifications`.
- `Resource` requires one or more `Qualifications`.

## 4. Design

### 4.1. Realization

The `Qualification` aggregate is responsible for all qualification management operations including register, update, and deactivate/reactivate.

- Aggregate Root: `Qualification`
- Repository: `IQualificationRepository` (+ EF Core `QualificationRepository`)
- Application Service: `QualificationService`
- Web/API: `QualificationController` (REST endpoints)
- Persistence: `QualificationEntityTypeConfiguration` (maps `StringId<Qualification>` to string column, `Description` as required)

#### 4.1.1. Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.1.2. Sequence Diagram

![SSD - Create Qualification](svg/sequence-diagram1.svg)

![SSD - Update Qualification](svg/sequence-diagram2.svg)

![SSD - Search/Filter Qualifications](svg/sequence-diagram3.svg)

### 4.2. Applied Patterns

To maintain a modular, scalable, and testable design for Qualifications Management, we applied the following design patterns:
- **Aggregate Root**: `Qualification` is the aggregate root that encapsulates all business rules related to qualifications.
- **Repository Pattern**: `IQualificationRepository` abstracts data access, allowing queries and persistence without coupling to a specific database implementation.
- **Service Layer**: `QualificationService` encapsulates all qualifications-related operations such as registration, update, (can have remove).
- **Specification / Query Objects**: For filtering and searching qualifications by id or description.

### 4.3. Acceptance Tests

**Test 1:** *Register Qualification*

**Refers to US 2.2.13.1** - Create qualification with required description

```
[Fact]
public async Task Create_Qualification_With_Valid_Description_Succeeds()
{
    var repo = new InMemoryQualificationRepository();
    var uow = new FakeUnitOfWork();
    var svc = new QualificationService(uow, repo);

    var created = await svc.AddAsync(new CreatingQualificationDto("STS Crane Operator"));

    Assert.False(string.IsNullOrWhiteSpace(created.Id));
    Assert.Equal("STS Crane Operator", created.Description);
}
````

**Test 2:** *Register Qualification(part 2)*

**Refers to US 2.2.13.1** - Reject empty description

```
[Fact]
public async Task Create_Qualification_With_Empty_Description_Fails()
{
    var repo = new InMemoryQualificationRepository();
    var uow = new FakeUnitOfWork();
    var svc = new QualificationService(uow, repo);

    await Assert.ThrowsAsync<ArgumentException>(async () =>
        await svc.AddAsync(new CreatingQualificationDto("  "))
    );
}
````

**Test 3:** *Search/List Qualifications*

**Refers to US 2.2.13.2** - Search/List returns by code or name

```
[Fact]
public async Task List_Returns_Inserted_Qualifications_And_Can_Filter_By_Name()
{
    var repo = new InMemoryQualificationRepository();
    var uow = new FakeUnitOfWork();
    var svc = new QualificationService(uow, repo);

    await svc.AddAsync(new CreatingQualificationDto("STS Crane Operator"));
    await svc.AddAsync(new CreatingQualificationDto("Truck Driver"));

    var all = await svc.GetAllAsync();
    Assert.Contains(all, q => q.Description.Contains("Crane"));
    Assert.Contains(all, q => q.Description.Contains("Truck"));
}
```

**Test 4:** *Assign Qualifications*

**Refers to US 2.2.13.3** - Assignment requires existing qualification (integration boundary)

```
[Fact]
public async Task Staff_Cannot_Assign_Unknown_Qualification()
{
    // Arrange staff service with qualification repo
    var qRepo = new InMemoryQualificationRepository();
    var staffRepo = new InMemoryOperationalStaffRepository();
    var uow = new FakeUnitOfWork();

    var staffSvc = new OperationalStaffService(uow, staffRepo, qRepo);

    // no qualifications created in qRepo
    var mec = new MecanographicNumber("1234567890");
    await staffRepo.AddAsync(new OperationalStaff(
        mec, new Name("Ana Maria"), PhoneNumber.Create("+351912345678"),
        Email.Create("ana@example.com"), true, AvailabilityType.Active));

    // Act
    var dto = await staffSvc.AddQualificationAsync(mec, "QUAL-UNKNOWN");

    // Assert - no exception, but nothing added because qualification doesn't exist
    var staff = await staffRepo.GetByIdAsync(mec);
    Assert.Empty(staff!.Qualifications);
}
```

## 5. Implementation

The **Qualifications Management** feature was implemented following DDD and Clean Architecture, with a clear separation between Domain, 
Application (Service layer), Infrastructure (EF Core), and Web (Controllers).

### 5.1 Structure (by layer)
- **Domain**
  - Entity/Aggregate Root: `Qualification` (Id: `StringId<Qualification>`, `Description`).
  - DTOs: `QualificationDto`, `CreatingQualificationDto`. 
  - Repository Abstraction: `IQualificationRepository`.
  - Service (App layer in Domain namespace): `QualificationService`.
- **Infrastructure**
  - EF Core DbSet: `DbSet<Qualification> Qualifications`.
  - Repository Implementation: `QualificationRepository`.
  - EF Configuration: `QualificationEntityTypeConfiguration`.
- **Web**
  - API Controller: QualificationController

## 6. Integration/Demonstration

The Qualifications Management feature integrates seamlessly through well-defined service layers.

### 6.1 Integration with Other Layers

- The **Domain Layer** encapsulates all business logic and domain invariants for qualifications management.
- The **Application Layer** orchestrates operations through QualificationService.
- The **Web Layer (ASP.NET Controllers)** provides endpoints for **register, update, search/filter**.

```C#
[Controller] --> [Application Service] --> [Domain Entity / Service] --> [Repository] --> [Database]
```

This separation enables:
- Easier testing and mocking of qualification operations. 
- Future replacement of infrastructure without affecting core logic.
- Reuse of the domain layer in other contexts (e.g., CLI tools, APIs, background services)

### 6.2 Demonstration

To demonstrate the functionality of the Staff Management feature:

- The domain diagram (`qualification-domain-model.puml`) can be rendered using **PlantUML** to visualize entities, value objects, and relationships. 
- Sequence diagrams illustrate key workflows for **registering, updating, and searching/listing qualifications**.
- Functional demonstrations are provided via API endpoints such as:
  - `POST /api/qualification` - Register a qualification
  - `PUT /api/qualification/{id}` - Update qualification
  - `GET /api/qualification` - List all qualifications
  - `GET /api/qualification/{id}` - Searches qualification by ID
  - `GET /api/qualification/description/{description}` - Searches qualification by its Description
These use cases validate that the implemented domain model supports the system’s business requirements and operational workflows.

## 7. Observations

- The **Qualifications Management Domain Model** was designed to be lightweight, extensible, and fully compliant with DDD principles, 
maintaining a strict separation between domain logic and infrastructure concerns.
- Using a strongly typed identifier (`StringId<Qualification>`) avoids primitive obsession and enforces consistency across entities 
while keeping the codebase type-safe.
- The **delete/remove operation** was intentionally omitted from the public API, since the user story only specifies creation and update. 
However, it remains available at the repository level for testing or internal cleanup purposes.
- The **Qualification entity** acts as a clear Aggregate Root, ensuring that all changes (creation and update) follow domain rules and 
that no invalid state can be persisted.
- The architecture supports **Clean Architecture principles**, meaning the domain layer remains independent from web and 
infrastructure layers — facilitating future migrations to SQL, distributed microservices, or additional APIs.