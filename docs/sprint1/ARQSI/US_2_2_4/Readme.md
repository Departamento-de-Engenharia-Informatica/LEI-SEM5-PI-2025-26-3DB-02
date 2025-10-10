# US 2.2.4 – As Port Operations Officer, I want to register and manage storage areas, so that loading and unloading operations can be planned and assigned accurately.

## 1. Context

The goal of this user story is to design and implement a **Storage Area Management** feature 
in the APBA Smart Port web application, following **Domain-Driven Design (DDD)** principles.  
This feature allows port officers to **register, update, and manage storage areas** (yards, 
warehouses) and track their **capacity, occupancy, location, and dock associations**.
Storage areas are essential for **logistics planning**, **cargo assignment**, and 
**operational optimization**, as they define where cargo will be temporarily stored 
before loading or after unloading.

### 1.1 List of Issues

#### Analysis
- Identify domain concepts: `StorageArea` (Aggregate Root), `StorageType`, `Capacity`, `Occupancy`, `Location`, and `DockReference`.
- Define aggregates, value objects, repositories, and query services.
- Ensure that updates prevent occupancy from exceeding capacity.
- Support associations between storage areas and docks.

#### Design
- Map the **StorageArea Aggregate** with all attributes and relationships.
- Use value objects for `Capacity` and `Occupancy` to enforce invariants.
- Model associations between `StorageArea` and `Dock`.
- Design repository interfaces and query services for search/filter.

#### Implement
- Implement `StorageArea` aggregate and `Capacity` value object.
- Implement `StorageAreaAppService` with create/update/search capabilities.
- Implement EF Core mappings and repository logic.

#### Test
- Unit tests for capacity/occupancy invariants.
- Integration tests for repository operations and dock associations.

## 2. Requirements

The system must allow port officers to **register, update, and manage storage areas** with all required attributes, ensuring they can be effectively assigned and queried.

**US 2.2.4** – As Port Operations Officer, I want to register and manage storage areas, so that loading and unloading operations can be assigned accurately.

**Acceptance Criteria:**
- **AC1** – Each storage area must have a **unique identifier**, **type** (yard or warehouse), and **location** within the port.
- **AC2** – Storage areas must specify **maximum capacity** (in TEUs) and **current occupancy**.
- **AC3** – By default, a storage area serves the entire port, but it may be **associated with specific docks**.
- **AC4** – **Distance** between docks and storage areas must be recorded.
- **AC5** – Updates must not allow **current occupancy > maximum capacity**.
- **AC6** – The system must validate input and return `400 Bad Request` if required fields are missing or invalid.
- 
- **AC7** – The system must return `404 Not Found` if an update is attempted on a non-existent storage area.
- **AC8** – The system must return `409 Conflict` if a storage area with the same identifier already exists.

**Dependencies/References:**
- Referenced by **Vessel Visit**, **Cargo Assignment**, and **Logistics Planning** modules.
- Related to `Dock` aggregate for proximity-based operations.
- Future optimization modules may use capacity and distance data.

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities:**
- `StorageArea` – Aggregate Root representing a yard or warehouse.
- `Dock` – Referenced entity representing docks served by the storage area.

**Value Objects:**
- `StorageLocation` – Defines the physical location of a storage area.
- `Capacity` – Maximum TEU capacity.
- `Occupancy` – Current number of TEUs stored.

**Relationships:**
- A `StorageArea` may serve one or more `Dock`s.
- Each `StorageArea` has one `StorageLocation`.

## 4. Design

### 4.1 Realization

The **StorageArea Aggregate** is responsible for managing storage data, occupancy rules, and dock associations.

- **Aggregate Root:** `StorageArea`
- **Value Objects:** `Location`
- **Repository:** `IStorageAreaRepository`
- **Query Service:** `StorageAreaCatalogService`
- **Application Service:** `StorageAreaAppService`

### 4.2 Diagrams
#### 4.2.1 Class Diagram – Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.2.2 Sequence Diagram

![SSD - Register StorageArea](svg/sequence-diagram1.svg)  
![SSD - Update StorageArea](svg/sequence-diagram2.svg)

### 4.3 Applied Patterns

To maintain a modular, scalable and testable design, we apply the following design patterns:

- **Aggregate Root** – `StorageArea` enforces domain invariants.
- **Value Object** – `Capacity`, `Occupancy`, and `StorageLocation` encapsulate validation logic.
- **Repository Pattern** – `IStorageAreaRepository` abstracts persistence.
- **Service Layer** – `StorageAreaAppService` orchestrates domain logic.
- **Query Service** – Supports search and filtering by type, capacity, or dock association.

### 4.4 Acceptance Tests

**Test 1:** *Prevent occupancy from exceeding capacity*

**Refers to AC5** - Storage Areas cant exceed occupancy greater than their maximum capacity.

```csharp
[Fact]
public void Cannot_Set_Occupancy_Greater_Than_Capacity()
{
    var capacity = new Capacity(1000);
    var storageArea = StorageArea.Create("YARD-01", StorageType.Yard, new StorageLocation("North Zone"), capacity);

    Assert.Throws<InvalidOperationException>(() => storageArea.UpdateOccupancy(1200));
}
```

**Test 2:** *Ensure storage area can be associated with docks*

**Refers to AC3** - Storage Areas must be associated with a specific dock.

```csharp
[Fact]
public void Can_Associate_StorageArea_With_Docks()
{
    var storageArea = StorageArea.Create("WARE-01", StorageType.Warehouse, new StorageLocation("East"), new Capacity(500));
    storageArea.AssignDocks(new[] { Guid.NewGuid(), Guid.NewGuid() });

    Assert.NotEmpty(storageArea.AssignedDockIds);
}
```

## 5. Implementation

The implementation of the **Storage Area Domain Model** follows **Domain-Driven Design (DDD)** principles, ensuring clear separation of concerns and enforcing all business rules.  
This domain serves as a critical foundation for **cargo assignment**, **vessel visit handling**, and **berth planning** workflows.

For the **Storage Area Management** context, the main components are structured as follows:

- **Entities (`Entities`)**:
    - `StorageArea` – Aggregate Root representing a physical storage space (yard or warehouse) with capacity and occupancy tracking.

- **Value Objects (`ValueObjects`)**:
    - `Capacity` – Ensures positive maximum TEU capacity.
    - `Occupancy` – Tracks current usage and prevents exceeding capacity.
    - `StorageLocation` – Identifies the physical location of the storage area.

- **Repositories (`Repositories`)**:
    - `IStorageAreaRepository` – Abstraction for data persistence operations (`AddAsync`, `UpdateAsync`, `FindByIdAsync`, etc.).

- **Services (`Services`)**:
    - `StorageAreaAppService` – Coordinates use cases such as register, update, assign docks, and update occupancy.
    - `StorageAreaQueryService` – Provides optimized queries for filtering and searching storage areas.

### 5.1 Implementation Evidence

- **Aggregate Root – `StorageArea`**  
  Enforces all business rules, including:
    - Unique identifier and type are required.
    - Occupancy cannot exceed capacity.
    - Default association with all docks unless explicitly specified.

- **Value Objects – `Capacity` & `Occupancy`**  
  Centralize validation and guarantee domain invariants:
    - `Capacity > 0`
    - `Occupancy ≥ 0` and `Occupancy ≤ Capacity`

- **Application Service – `StorageAreaAppService`**  
  Handles orchestration of all storage area operations:
    - `RegisterAsync` – Creates a new storage area. Returns `201 Created` with a reference to the created resource.
    - `UpdateAsync` – Updates capacity, occupancy, location, or type. Returns `200 OK` or `404 Not Found` if the resource does not exist.
    - `AssignDocksAsync` – Associates specific docks with the storage area. Returns `200 OK` or `400 Bad Request` if dock IDs are invalid.
    - `UpdateOccupancyAsync` – Updates current occupancy with validation. Returns `409 Conflict` if the new occupancy exceeds capacity.

- **Repository – `IStorageAreaRepository`**  
  Handles persistence and querying for storage areas and their associations.

- **Testing**
    - **Unit Tests:** Validate capacity/occupancy constraints and dock assignments.
    - **Integration Tests:** Ensure correct repository persistence and query results.

## 6. Integration/Demonstration

The **Storage Area** domain integrates with multiple bounded contexts, especially **Vessel Visit**, **Cargo Planning**, and **Dock Management**.  
It enables cargo to be efficiently assigned and storage to be monitored and optimized.

### 6.1 Integration with Other Layers

- The **Domain Layer** is **decoupled** from infrastructure and presentation layers.
- The **Application Layer** orchestrates domain operations and enforces business rules.
- The **Web Layer (ASP.NET Controllers)** exposes endpoints for managing storage areas.

```csharp
[Controller] --> [Application Service] --> [Domain Entity / Service] --> [Repository] --> [Database]
```

This separation enables:
- Easier unit testing and mocking.
- Replacing infrastructure with minimal impact.
- Reusing domain logic across APIs or services.

**REST compliance:**
- `201 Created` with `Location` header on successful creation.
- `200 OK` on successful updates.
- `204 No Content` if the operation completes with no body.
- `400 Bad Request` for invalid input or domain violations.
- `404 Not Found` if the resource does not exist.
- `409 Conflict` if a storage area already exists or occupancy exceeds capacity.
- All error responses follow the `ProblemDetails` standard for consistent error handling.

## 6.2 Demonstration

To validate the functionality of the **Storage Area Management Domain Model**, the following endpoints and visual artifacts are provided:

- **API Endpoints**:
    - `POST /api/storage-areas` – Register a new storage area
    - `PUT /api/storage-areas/{id}` – Update capacity, occupancy, or location
    - `PUT /api/storage-areas/{id}/assign-docks` – Assign docks to a storage area
    - `GET /api/storage-areas` – List or filter storage areas

- **Visualization Tools**:
  - **Domain diagram** (`storage-area-domain-model.puml`): Shows the `StorageArea` aggregate, value objects (`Capacity`, `Occupancy`, `StorageLocation`), and relationships.
  - **Sequence diagrams**: Illustrate workflows for registering a storage area, updating occupancy, and assigning docks.

## 7. Observations

- The **Storage Area Management** model is **modular**, **extensible**, and fully aligned with **DDD principles**, enabling future expansion without major refactoring.
- **Value objects** for `Capacity` and `Occupancy` centralize validation and ensure domain invariants are always maintained.
- **Dock associations** provide a foundation for **proximity-based optimization algorithms**, improving logistics and planning efficiency.
- Applying **Clean Architecture** principles improves **testability**, **scalability**, and **maintainability**, ensuring long-term sustainability of the solution.
- The design is ready for seamless integration with **Vessel Operations**, **Berth Planning**, and **Logistics Optimization** bounded contexts.
- - The application layer now fully enforces REST semantics and domain invariants, ensuring predictable behavior and improving integration reliability with external systems.
- By separating occupancy logic, dock associations, and validation into distinct methods, the domain is prepared for future extensions such as real-time cargo tracking or predictive capacity forecasting.