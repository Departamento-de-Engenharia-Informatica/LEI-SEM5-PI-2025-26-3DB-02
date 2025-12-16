# US 2.2.12 – As a Logistics Operator, I want to register and manage physical resources (create, update, deactivate), so that they can be accurately considered during planning and scheduling operations.

## 1. Context

The goal of this user story is to design and implement a **Physical Resource Management** feature in the APBA Smart Port web application, following **Domain-Driven Design (DDD)** principles.  
This feature enables logistics operators to **create, update, deactivate, and manage physical port resources**, such as cranes, trucks, and other operational equipment. These resources are critical for vessel handling, cargo movement, yard operations, and overall port logistics.

The system must support **dynamic updates** of resource data, including **operational capacity, assigned areas, status, setup time, and qualification requirements**, while preserving historical data for auditing and planning purposes.  
By accurately modelling and managing these resources, the port can ensure **efficient allocation**, **optimized scheduling**, and **safe operations**.

### 1.1 List of Issues

#### Analysis:
- Identify domain concepts: `Resource`, `ResourceType`, `OperationalCapacity`, `AvailabilityStatus`, `SetupTime`, `Qualification`, `StorageArea`.
- Define aggregates, value objects, and repositories responsible for resource lifecycle management.
- Ensure search and filtering by **code**, **description**, **type**, and **status**.

#### Design:
- Map the **Resource Aggregate** with all required attributes.
- Implement domain logic for **activation**, **deactivation**, and **update** while preserving historical data.
- Support associations with **storage areas**, **docks**, and **qualification requirements**.

#### Implement:
- Implement `Resource.Create()` and `Resource.Update()` domain methods.
- Implement `Resource.Deactivate()` and `Resource.Reactivate()` without deleting data.
- Expose REST endpoints and application services for resource lifecycle management.

#### Test:
- Unit tests for invariants (unique code, valid operational capacity, non-negative setup time).
- Integration tests for repository queries and filtering by type or status.

---

## 2. Requirements

The system must allow logistics operators to **register, update, deactivate, and reactivate** physical resources, storing all relevant information for planning, scheduling, and auditing.

**US 2.2.12** – As a Logistics Operator, I want to register and manage physical resources (create, update, deactivate), so that they can be accurately considered during planning and scheduling operations.

**Acceptance Criteria:**
- **AC1** – Each resource must have a **unique alphanumeric code** and a **description**.
- **AC2** – Each resource must store its **operational capacity**, which varies depending on its type (e.g., containers/hour for cranes, containers/trip for trucks).
- **AC3** – Each resource must store its **assigned area** (e.g., Dock A, Yard B), if applicable.
- **AC4** – Each resource must have a **current availability status** (`ACTIVE`, `INACTIVE`, `OUT_OF_SERVICE`).
- **AC5** – Each resource must store its **setup time (minutes)**, if applicable.
- **AC6** – Each resource must include **qualification requirements** to ensure only certified staff can operate it.
- **AC7** – **Deactivation/reactivation** must not delete resource data but preserve it for auditing and historical planning.
- **AC8** – Resources must be **searchable and filterable** by **code**, **description**, **type**, and **status**.

**Dependencies/References:**
- Referenced by **Berth Planning** and **Vessel Visit Scheduling** for resource allocation.
- Required by **Staff Scheduling** to match staff qualifications with available resources.
- Interacts with **Storage/Yard Management** and **Operations Monitoring** modules.

---

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities:**
- `Resource` – Represents a physical resource used in port operations.
- `OperationalStaff` – Represents staff assigned to operate resources.
- `Qualifications` – Represents certification requirements to operate a resource.

**Value Objects:**
- `ResourceType` – Enum: `STS_CRANE`, `YARD_CRANE`, `TRUCK`, `TERMINAL_TRACTOR`, `OTHER`.
- `OperationalCapacity` – Capacity representation (containers/hour, containers/trip, etc.).
- `SetupTime` – Time required to prepare the resource for use.
- `AvailabilityStatus` – Enum: `ACTIVE`, `INACTIVE`, `OUT_OF_SERVICE`.

**Relationships:**
- A `Resource` may be assigned to a `StorageArea` or `Dock`.
- A `Resource` is associated with one or more `Qualifications`.
- A `Resource` may be linked to one or more `OperationalStaff`.

---

## 4. Design

### 4.1 Realization

The **Resource Aggregate** encapsulates all data and behavior related to physical resources.

- **Aggregate Root:** `Resource`
- **Value Objects:** `ResourceType`, `OperationalCapacity`, `SetupTime`, `AvailabilityStatus`
- **Repository:** `IResourceRepository`
- **Application Service:** `ResourceManagementService`

#### 4.1.1 Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.1.2 Sequence Diagram

![SSD - Create Resource](svg/sequence-diagram1.svg)  
![SSD - Update Resource](svg/sequence-diagram2.svg)  
![SSD - Deactivate Resource](svg/sequence-diagram3.svg)

---

### 4.2 Applied Patterns

- **Aggregate Root:** `Resource` controls lifecycle, invariants, and state changes.
- **Value Objects:** Encapsulate attributes like capacity and setup time with validation.
- **Repository Pattern:** Abstracts persistence of resource data.
- **Domain Service:** Handles validation and business rules across aggregates (e.g., qualification checks).
- **Specification Pattern:** Used for filtering and searching resources.

---

### 4.3 Acceptance Tests

**Test 1:** *Ensure unique resource code*

```csharp
[Fact]
public void Cannot_Create_Resource_With_Duplicate_Code()
{
    var resource = Resource.Create("CRN001", "STS Crane", ResourceType.STS_CRANE, new OperationalCapacity(50));
    repository.Add(resource);
    Assert.Throws<DuplicateResourceException>(() => repository.Add(resource));
}


````

**Test 2:** *Deactivate resource without deletion*

```csharp
[Fact]
public void Can_Deactivate_Resource()
{
    var resource = Resource.Create("CRN001", "STS Crane", ResourceType.STS_CRANE, new OperationalCapacity(50));
    resource.Deactivate();
    Assert.Equal(AvailabilityStatus.INACTIVE, resource.Status);
}

````

**Test 3:** *Search resource by type and status*

```csharp
[Fact]
public async Task Search_By_Type_And_Status()
{
    var results = await svc.SearchAsync(new ResourceFilter(ResourceType.TRUCK, AvailabilityStatus.ACTIVE));
    Assert.All(results, r => Assert.Equal(ResourceType.TRUCK, r.Type));
}

```
## 5. Implementation

The implementation of the **Resource Management** feature follows **Domain-Driven Design (DDD)** principles, ensuring a clean separation of concerns, strong invariants, and scalability.  
This domain is a fundamental part of the **Operations & Logistics Bounded Context**, allowing logistics operators to manage port resources throughout their lifecycle while keeping historical data intact.

For the **Resource Management** context, the main components are structured as follows:

- **Entities (`Entities`)**:
    - `Resource` – Aggregate Root representing a physical asset used in port operations. It encapsulates all lifecycle information such as code, description, operational capacity, assigned area, and availability status.
    - `Qualifications` – Represents certification requirements for operating a resource.
    - `OperationalStaff` – Represents staff members qualified to operate the resource.

- **Value Objects (`ValueObjects`)**:
    - `ResourceType` – Represents the type of resource (`STS_CRANE`, `YARD_CRANE`, `TRUCK`, etc.).
    - `OperationalCapacity` – Holds data about the resource’s capacity (containers/hour, containers/trip, etc.).
    - `SetupTime` – Defines the preparation time before the resource becomes operational.
    - `AvailabilityStatus` – Represents the current availability state (`ACTIVE`, `INACTIVE`, `OUT_OF_SERVICE`).

- **Repositories (`Repositories`)**:
    - `IResourceRepository` – Abstraction for data access and persistence, including operations like `AddAsync`, `UpdateAsync`, `FindByCodeAsync`, `DeactivateAsync`, and search/filter queries.

- **Services (`Services`)**:
    - `ResourceManagementService` – Handles commands for creating, updating, deactivating, and reactivating resources.
    - `ResourceQueryService` – Provides optimized read operations for searching and filtering by code, description, type, and status.

### 5.1 Implementation Evidence

- **Aggregate Root – `Resource`**  
  The `Resource` entity is the core of this feature. It maintains all state transitions, validation logic, and ensures historical integrity.  
  Domain rules enforced:
    - Resource codes must be unique and immutable.
    - Operational capacity and setup time must be positive.
    - Deactivation and reactivation must not delete historical data.
    - Qualification requirements must be verified before scheduling.

  Domain methods include:
    - `Create()` – Registers a new resource with all required attributes.
    - `Update()` – Modifies mutable attributes while preserving identity.
    - `Deactivate()` – Sets the status to `INACTIVE` without deletion.
    - `Reactivate()` – Sets the status back to `ACTIVE`.

- **Application Service – `ResourceManagementService`**  
  Coordinates the resource lifecycle operations:
    - `RegisterAsync()` – Validates uniqueness, creates and persists a new resource.
    - `UpdateAsync()` – Applies field changes and ensures business rules.
    - `DeactivateAsync()` – Safely deactivates a resource while maintaining audit logs.
    - `ReactivateAsync()` – Re-enables a resource for scheduling.

- **Repository – `IResourceRepository`**  
  Provides methods for data access, search, and filtering. The repository ensures that all queries respect domain invariants and return only valid entities.

- **Testing**
    - **Unit Tests:** Validate invariants such as unique codes, positive capacities, and correct state transitions.
    - **Integration Tests:** Verify repository operations and filtering queries.
    - **Behavioral Tests:** Simulate end-to-end lifecycle flows (create → deactivate → reactivate).

---

## 6. Integration/Demonstration

The **Resource Management** feature integrates seamlessly with other parts of the APBA Smart Port system, supporting efficient planning, scheduling, and operations.

### 6.1 Integration with Other Layers

- **Domain Layer:**  
  Encapsulates business rules and lifecycle logic for resources. Handles state transitions and enforces invariants.

- **Application Layer:**  
  Orchestrates use cases and validates requests before delegating to the domain layer.

- **Infrastructure Layer:**  
  Implements persistence through `IResourceRepository` using technologies such as Entity Framework Core or other ORM frameworks.

- **Web Layer (ASP.NET Controllers):**  
  Exposes HTTP endpoints for resource creation, updating, deactivation, reactivation, and search operations.

```csharp
[Controller] --> [Application Service] --> [Domain Entity / Service] --> [Repository] --> [Database]

```

This layered approach ensures:
- High testability and loose coupling between layers. 
- Infrastructure independence for future database or API changes. 
- Reusability of domain logic across multiple interfaces (APIs, CLI tools, background services).

### 6.2 Demonstration

To demonstrate the functionality of the **Resource Management** feature, several API endpoints are provided to cover all aspects of the resource lifecycle, from creation to deactivation and search. These endpoints are part of the `ResourceController` in the web layer and interact with the `ResourceManagementService` in the application layer.

#### API Endpoints

- `POST /api/resources` – Register a new resource with all required fields (code, description, type, capacity, area, setup time, status, qualifications).
- `PUT /api/resources/{id}` – Update the details of an existing resource.
- `PATCH /api/resources/{id}/deactivate` – Deactivate a resource without deleting it from the system.
- `PATCH /api/resources/{id}/activate` – Reactivate a previously deactivated resource.
- `GET /api/resources?type=STS_CRANE&status=ACTIVE` – Search and filter resources by type, status, code, or description.

#### Use Cases Demonstrated

- **Registering a New Resource:**  
  A logistics operator creates a new STS crane with a defined operational capacity, setup time, and qualification requirements.  
  The system validates all fields and stores the new resource in the repository.

- **Updating Resource Details:**  
  An operator updates the operational capacity of a yard crane due to an equipment upgrade.  
  All invariants are re-validated before persisting changes.

- **Deactivation and Reactivation:**  
  A truck is taken out of service for maintenance (`INACTIVE`) and reactivated once operational.  
  Historical data remains intact for reporting and auditing purposes.

- **Search and Filtering:**  
  During berth planning, the system filters available cranes and trucks by status and assigned area, enabling optimal allocation of resources for vessel operations.

These scenarios validate that the implemented domain model fully supports the user story’s business requirements and integrates smoothly into port operations.

---

## 7. Observations

- The **Resource Management** domain provides a comprehensive and auditable lifecycle for all physical equipment involved in port operations, from creation to decommissioning.
- The **non-destructive deactivation/reactivation approach** ensures that historical data is preserved for analytics, reporting, and strategic planning.
- The inclusion of **qualification requirements** enhances safety and compliance by ensuring that only certified personnel can operate specific equipment.
- **Search and filtering capabilities** provide logistics operators with efficient tools for planning and real-time decision-making.
- Applying **Domain-Driven Design (DDD)** and **Clean Architecture** principles ensures that this domain is highly **extensible**, **testable**, and **maintainable**.
- The current design lays a strong foundation for future extensions, such as:
    - Integration with predictive maintenance systems.
    - Automatic scheduling and allocation based on availability and qualifications.
    - IoT-based telemetry for real-time status and performance monitoring.

