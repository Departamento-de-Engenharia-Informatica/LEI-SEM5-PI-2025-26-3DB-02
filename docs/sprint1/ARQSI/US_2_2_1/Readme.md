# US 2.2.1 – As Port Operations Officer, I want to create and update vessel types, so that vessels can be classified consistently and their operational constraints are properly defined.

## 1. Context

The goal of this user story is to design and implement a Vessel Type Management feature in the APBA
Smart Port web application, following **DDD (Domain-Driven Design)** principles.
This feature enables the registration, update, and management of docks within the port,
including their identifiers, physical characteristics, locations, and compatibility with
vessel types.
Vessel Types classify vessels and provide operational constraints and capacity metadata
that other features (e.g., Dock Management, Vessel Registry, Berth Planning) will reference.

### 1.1 List of issues

#### Analysis
- Identify domain concepts: **VesselType** (entity/aggregate root), **TEUCapacity** (VO), **SpaceConstraints** (VO: rows, bays, tiers).
- Define aggregates, value objects, repositories, and query services.
- Ensure search/filter by **name** and **description**.

#### Design
- Map the **VesselType Aggregate**.
- Value objects for **capacity** and **constraints** with invariants (non-negative, logical bounds).
- Repository for persistence and a query service for search/filter.

#### Implement
- Implement `VesselType` aggregate (create/update).
- Implement `VesselTypeAppService` (create/update/search).
- Implement EF Core mappings.

#### Test
- Unit tests for invariants (required fields, non-negative, limits).
- Integration tests for repository queries and filters.

## 2. Requirements

The system must allow port officers to register and update vessel types with all required attributes,
ensuring they can be efficiently managed and queried.

**US 2.2.1** - As Port Operations Officer, I want to create and update **vessel types**, so that vessels can be classified consistently and their operational constraints are properly defined.

**Acceptance Criteria:**
- **AC1** – Each vessel type includes **name**, **description**, **capacity** (e.g., TEUs), and **operational constraints** (max **rows**, **bays**, **tiers**).
- **AC2** – Vessel types are **available for reference** when registering vessel records (read-model exposure).
- **AC3** – Vessel types are **searchable/filterable** by **name** and **description**.
- **AC4** – The system must prevent the registration of vessel types with duplicate names and return a `409 Conflict`.
- **AC5** – The system must validate inputs (e.g., positive capacity, non-negative constraints) and return `400 Bad Request` if invalid.
- **AC6** – The system must return `404 Not Found` if an update is attempted on a non-existent vessel type.

**Dependencies/References:**
- Referenced by **Vessel Aggregate** and **Dock Management** (compatibility lists).
- May be used by **Planning/Allocation** policies.

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities:**
- `VesselType` – identity, name, description, capacity, constraints.

**Value Objects:**
- `TEUCapacity` – `value: float` (>0).
- `SpaceConstraints` – `rows`, `bays`, `tiers` (>=0), optional uppers.

**Relationships:**
- `Vessel` references `VesselType` (read-only from this US).|

## 4. Design

### 4.1. Realization

The Vessel Aggregate is responsible for managing all vessel-related data and behavior.

- **Aggregate Root:** `VesselType`
- **Value Objects:** `TEUCapacity`, `SpaceConstraints`
- **Repository:** `IVesselTypeRepository`
- **Query Service:** `VesselTypeCatalogService`
- **Application Service:** `VesselTypeAppService`

### 4.2. Diagrams
#### 4.2.1. Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.2.2. Sequence Diagram

![SSD - Register Dock](svg/sequence-diagram1.svg)

![SSD - Update Dock](svg/sequence-diagram2.svg)

### 4.3. Applied Patterns

To maintain a modular, scalable and testable design, we apply the following design patterns:
- **Aggregate Root**: controls invariants and updates.
- **Value Object**: encapsulates validation for capacity/constraints.
- **Repository Pattern**: abstracts persistence.
- **Service Layer**: orchestrates use cases.
- **Query Service**: supports AC 2.2.1.3 (search/filter).

### 4.4. Acceptance Tests

**Test 1:** *Prevent invalid capacity*

**Refers to AC1** - Vessel Types must always have valid physical characteristics.

```csharp
[Fact]
public void Cannot_Create_VesselType_With_NonPositive_Capacity()
{
    var c = new SpaceConstraints(rows: 20, bays: 10, tiers: 6);
    Assert.Throws<ArgumentException>(() => VesselType.Create("Panamax", "Desc", new TEUCapacity(0), c));
}
````

**Test 2:** *Prevent negative constraints*

**Refers to AC1** - Vessel Types must always have valid physical characteristics.

```csharp
[Fact]
public void Cannot_Create_VesselType_With_Negative_Constraints()
{
    Assert.Throws<ArgumentException>(() => new SpaceConstraints(rows: -1, bays: 10, tiers: 6));
}
````

**Test 3:** *Ensure that can be searched by name/description*

**Refers to AC3** - Vessel Types must be possible to be searched by name or description.

```csharp
[Fact]
public async Task Search_By_Name_And_Description()
{
    var results = await svc.SearchAsync(new VesselTypeFilter(name:"max", description:null), default);
    Assert.All(results, r => Assert.Contains("max", r.Name, StringComparison.OrdinalIgnoreCase));
}
```
## 5. Implementation

The implementation of the **Vessel Types Domain Model** follows **Domain-Driven Design (DDD)** 
principles, directly mapping the concepts identified during the analysis and design stages. 
This domain is a foundational part of the **Vessel Management Bounded Context**, as vessel types 
are referenced by multiple other aggregates (such as `Vessel`, `VesselVisit`, and `Dock`).
The goal of this implementation is to provide a robust model for **creating, updating, storing, 
and querying vessel types**, while enforcing domain invariants and supporting future extensions.

For the **Vessel Types** context, the main components are structured as follows:

- **Entities (`Entities`)**:
    - `VesselType` – Aggregate Root that represents a category of vessel with attributes such as name, description, capacity (TEU), and operational constraints.

- **Value Objects (`ValueObjects`)**:
    - `VesselConstraints` – Encapsulates technical constraints such as maximum number of rows, bays, and tiers.
    - `Capacity` – A value object that ensures capacity (TEU) is a valid positive number.

- **Repositories (`Repositories`)**:
    - `IVesselTypeRepository` – Abstraction for data persistence operations (`AddAsync`, `UpdateAsync`, `FindByNameAsync`, `SearchAsync`, etc.), ensuring the domain is decoupled from infrastructure details.

- **Services (`Services`)**:
    - `VesselTypeAppService` – Coordinates use cases such as creation, update, and search.
    - `VesselTypeQueryService` – Provides optimized read-model queries for filtering and listing vessel types by name and description.

### 5.1 Implementation Evidence

- **Aggregate Root – `VesselType`**  
  The `VesselType` entity is responsible for maintaining core information about each vessel category.  
  It enforces domain invariants such as:
    - `Name` and `Description` cannot be empty.
    - `Capacity` must be greater than zero.
    - Constraints (`rows`, `bays`, `tiers`) must also be positive values.

  Creation is performed through a factory-style method `VesselType.Create(...)` to ensure all invariants are validated before the entity is instantiated. Updates are handled through an `Update(...)` method that re-validates invariants.

- **Value Object – `VesselConstraints`**  
  This value object groups the operational parameters (`MaxRows`, `MaxBays`, `MaxTiers`) and ensures they are consistent. By encapsulating them in a separate object, immutability and validation logic are centralized.

- **Application Service – `VesselTypeAppService`**  
  This service orchestrates all use cases and ensures proper validation and REST compliance:
    - `RegisterAsync` – Creates a new vessel type after validating uniqueness (`409 Conflict`) and domain invariants.
    - `UpdateAsync` – Updates an existing vessel type and returns `404 Not Found` if the entity does not exist.
    - `SearchAsync` – Provides filtering capabilities by name and description.

- **Repository – `IVesselTypeRepository`**  
  Encapsulates all data persistence logic.
    - Implements standard CRUD operations.
    - Provides search and filtering capabilities for listing vessel types by name, description, or both.

- **Testing**
    - **Unit Tests** ensure that invalid input (e.g., negative capacity, empty name) results in exceptions.
    - **Integration Tests** validate repository queries and search functionalities.
    - Tests also verify that vessel types remain immutable once referenced by a `Vessel`.

## 6. Integration/Demonstration

The Vessel Types domain integrates seamlessly with other parts of the system — particularly `Vessel` registration and `VesselVisit` scheduling — by acting as a reference catalog for classification and operational planning.

### 6.1 Integration with Other Layers

- The **Domain Layer** is entirely **decoupled** from infrastructure and presentation layers. All database operations are handled through the `IVesselTypeRepository`.
- The **Application Layer** orchestrates domain operations via `VesselTypeAppService`, ensuring that application logic (like validation and duplication checks) does not leak into the domain or web layers.
- The **Web Layer (ASP.NET Controllers)** exposes endpoints for creating, updating, and querying vessel types.

```csharp
[Controller] --> [Application Service] --> [Domain Entity / Service] --> [Repository] --> [Database]
```

This structure allows for:
- Easier testing and mocking of domain behavior. 
- Infrastructure replacements (e.g., switching databases) with minimal changes. 
- Reuse of domain logic across other interfaces (APIs, CLI tools, background services).

**REST compliance:**
- `201 Created` with `Location` on successful creation.
- `200 OK` on successful update.
- `400 Bad Request` for invalid input.
- `404 Not Found` for missing resources.
- `409 Conflict` for duplicates.
- `503 Service Unavailable` for infrastructure errors.
- All errors follow the `ProblemDetails` specification.

### 6.2 Demonstration

To demonstrate the functionality of the **Vessel Types Domain Model**, several integration points and API endpoints are provided:

- **API Endpoints**:
    - `POST /api/vessel-types` – Register a new vessel type. 
    - `PUT /api/vessel-types/{id}` – Update existing vessel type details. 
    - `GET /api/vessel-types` – Search and filter vessel types by name or description.
- **Visualization Tools**:
  - Domain model diagram (`vessel-types-domain-model.puml`) shows `VesselType`, `VesselConstraints`, and relationships. 
  - Sequence diagrams illustrate workflows for registering and updating vessel types.

These components validate that the system meets the US 2.2.1 acceptance criteria and is ready to support dependent operations like vessel registration and berth scheduling.

## 7. Observations

- The **Vessel Types** model is designed to be **scalable** and **extensible**, allowing new classification criteria or constraints to be added without breaking existing functionality. 
- Encapsulating constraints and capacity in **Value Objects** reduces duplication and improves validation consistency. 
- Treating `VesselType` as an **Aggregate Root** ensures strong consistency and protects the integrity of references from other bounded contexts (e.g., `Vessel`, `Dock`, `VesselVisit`). 
- Applying **Clean Architecture** principles improves testability and decoupling, ensuring that the model can evolve independently of infrastructure or user interface changes.