# US 2.2.5 – As a Port Authority Officer, I want to register new shipping agent organizations, so that they can operate within the port’s digital system.

## 1. Context

The goal of this user story is to design and implement a **Shipping Agent Representative Management** feature
in the APBA Smart Port web application, following **Domain-Driven Design (DDD)** principles.  
This feature allows port officers to **register and manage shipping agent representatives**.
The objective is to make sure that each representative is allowed to use and interact with the system on behalf og their organization.
### 1.1 List of Issues

#### Analysis
- Identify domain concepts: `Shipping Agent` (Aggregate Root), `Shipping Agent Representative`, `Name`, `ScalingRequest`, `CitizenId`,`PhoneNumber` and `Email`.
- Define all of the necessary aggregates, objects, repositories, and query services.
- Ensure that each registration only happens if that organization hasn't been registered before.
- Ensure that each deactivation only happens if that representative exists.
- Ensure that each update only happens if the new information is valid. 

#### Design
- Map the **Shipping Agent Aggregate** and all of its surrounding objects only to the point that these are helpful for understanding.
- Use value objects for `CitizenId`, `PhoneNumber` and `Email` to enforce invariants.
- Model associations between `ShippingAgentRepresentative`s and `VesselVisit`.
- Design repository interfaces and query services for search/filter and registartion/updating.

#### Implement
- Implement `Shipping Agent` aggregate, its representatives and related/necesssary value objects.
- Implement `ShippingAgentAppService` with registration capabilities.
- Implement EF Core mappings and repository logic.

#### Test
- Unit tests for the different value objects making sure that the model is the one who enforces the creation and registration of Representatives to be correct .
- Integration tests to make sure that the different entities and value objects of the aggregate are functioning properly.
- Application service tests, to check if the different services and features are properly functioning.

## 2. Requirements

The system must allow port officers to **manage shipping agent representatives** with all required attributes.

**US 2.2.6** – As a Port Authority Officer, I want to register and manage representatives of a shipping agent organization (create, update, deactivate), so that the right individuals are authorized to interact with the system on behalf of their organization.

**Acceptance Criteria:**
- **AC1** – Each representative must be associated with exactly one shipping agent organization.
- **AC2** – Required representative details include name, citizen ID, nationality, email, and phone number.
- **AC4** – The system must validate input and return `400 Bad Request` if required fields are missing or invalid.
- **AC5** – The system must return `409 Conflict` if a Shipping Agent Representative with the same `CitizenId` already exists.

**Dependencies/References:**
- Related to `VesselVisit` aggregate.

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities:**
- `ShippingAgentRepresentative` – Entity representing the Representative of the Organization.
- `Vessel` – Related entity representing vessels owned by the organization.

**Value Objects:**
- `Address` – Defines the physical location of the organization.
- `TaxNumber` – Defines the number of government tax.
- `Name` – The name of the organization, one legal and one alternative.

**Relationships:**
- A `ShippingAgentRepresentative` has 1 `Name`.
- A `ShippingAgentRepresentative` has 0 or more `ScalingRequests`.
- A `ShippingAgentRepresentative` has 1 `CitizenId`.
- A `ShippingAgentRepresentative` has 1 `PhoneNumber`.
- A `ShippingAgentRepresentative` has 1  `Email`.
- A  `ShippingAgentOrg` has 1 or more `ShippingAgentRepresentative` 

## 4. Design

### 4.1 Realization

The **Shipping Agent Aggregate** is responsible for managing organization, their representatives and all personal information about them and itself.

- **Aggregate Root:** `Shipping Agent`
- **Value Objects:** `Address`, `TaxNumber`, `Name`
- **Repository:** `ShippingAgentRepository`
- **Query Service:** `ShippingAgentCatalogService`
- **Application Service:** `ShippingAgentAppService`

### 4.2 Diagrams
#### 4.2.1 Class Diagram – Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.2.2 Sequence Diagram

![SSD - Register StorageArea](svg/sequence-diagram1.svg)  
![SSD - Update StorageArea](svg/sequence-diagram2.svg)

### 4.3 Applied Patterns

To maintain a modular, scalable and testable design, we apply the following design patterns:

- **Aggregate Root** – `Shipping Agent` enforces domain invariants.
- **Value Object** – `CitizenId` and `Address` encapsulate validation logic.
- **Repository Pattern** – `ShippingAgent` abstracts persistence.
- **Service Layer** – `ShippingAgentAppService` orchestrates domain logic.
- **Query Service** – Supports search and filtering Representatives by Nationality. //are we supposed to filter to find groups like nationality or also things that would give us a unique person like email...

### 4.4 Acceptance Tests

**Test 1:** *Making sure that the identifier `citizenId` is in the correct format.*
**Test 2:** *Making sure that the `Name` is in the correct format.*
**Test 3:** *Making sure that the `PhoneNumber` is in the correct format.*
**Test 3:** *Making sure that the `Email` is in the correct format.*
**Test 3:** *Check the association with `VesselVisit`s.*


**Refers to AC1** - Each organization must have at least an identifier, legal and alternative names, an address, its
tax number.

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

The implementation of the **Shipping Agent Domain Model** follows **Domain-Driven Design (DDD)** principles, ensuring clear separation of concerns and enforcing all business rules.  
This domain serves as a critical foundation for **Organization registration**, and **management of representatives** workflows.

For the **Shipping Agent Management (both organizations and representatives)** context, the main components are structured as follows:

- **Entities (`Entities`)**:
- `ShippingAgentRepresentative` – Entity representing the Representative of the Organization.
- `Vessel` – Related entity representing vessels owned by the organization.
- `ScalingRequest`- Entity that represents and specifies the request.  HELP
-
- **Value Objects (`ValueObjects`)**:
- `CitizenId` – Identifies the individual representative
- `PhoneNumber` – Unique form of contact with the individual representative.
- `Email` – Unique form of contact with the individual representative.
- `Name` – Identifies the name of the representative.

- **Repositories (`Repositories`)**:
    - `IShippingAgentRepository` – Abstraction for data persistence operations (`AddAsync`, `UpdateAsync`, `FindByIdAsync`, etc.).

- **Services (`Services`)**:
    - `ShippingAgentAppService` – Coordinates the management of representatives.
    - `ShippingAgentQueryService` – Provides optimized queries for filtering and searching representatives.

### 5.1 Implementation Evidence

- **Aggregate Root – `StorageArea`**  
  Enforces all business rules, including:
    - Unique identifier is required.
    - All attributes must comply with the format rules.

- **Value Objects – `CitizenId`, `PhoneNumber` & `Email`**  
  Centralize validation and guarantee domain invariants:
- `Address` – Defines the physical location of the organization.
- `TaxNumber` – Defines the number of government tax.
- `Name` – The name of the organization, one legal and one alternative.


- **Application Service – `ShippingAgentAppService`**  
  Handles orchestration of all Organization operations:
    - `RegisterAsync` – Registers a new Representative. Returns `201 Created` with a reference to the created resource or `409 Conflict` if the resource already existed.
    - `UpdateAsync` – Updates Representatives. Returns `200 OK` or `404 Not Found` if the resource does not exist.
    - `DeactivateAsync` - Deactivates Representatives. Returns `200 OK` or `404 Not Found` if the resource does not exist.
    - `AssignRepToOrg` - Associate a specific Representative to a specific Organization. Returns `200 OK` or `400 Bad Request` if any input is invalid (meaning the resources do not exist).
- **Repository – `IShippingAgentRepository`**  
  Handles persistence and querying for Representatives and their associations.

- **Testing**
    - **Unit Tests:** Validate citizenId/PhoneNumber/Email constraints.
    - **Integration Tests:** Ensure correct repository persistence and query results.

## 6. Integration/Demonstration

The **Shipping Agent** domain integrates with multiple bounded contexts, especially **Vessel** and **Vessel Visit**.  
It enables Representatives to manage and create information about Vessel Visits.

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
- `201 Created` on successful creation.
- `200 OK` on successful updates.
- `204 No Content` if the operation completes with no body.
- `400 Bad Request` for invalid input or domain violations.
- `200 OK` on successful deactivations.
- `404 Not Found` for updates where the resource does not exist.
- `409 Conflict` if there is an attempt to register a Representative that is already registered.
- All error responses follow the `ProblemDetails` standard for consistent error handling.

## 6.2 Demonstration

To validate the functionality of the **Shipping Agent Organization Domain Model**, the following endpoints and visual artifacts are provided:

- **API Endpoints**:
    - `POST /api/shipping-org` – Register a new Representative
    - `PUT /api/org-representative/{id}` – Update personal information or deactivate it.
  - `GET /api/storage-areas` – List or filter representatives
- **Visualization Tools**:
    - **Domain diagram** (`storage-area-domain-model.puml`): Shows the `StorageArea` aggregate, value objects (`Capacity`, `Occupancy`, `StorageLocation`), and relationships.
    - **Sequence diagrams**: Illustrate workflows for registering a storage area, updating occupancy, and assigning docks.

## 7. Observations

- The **Storage Area Management** model is **modular**, **extensible**, and fully aligned with **DDD principles**, enabling future expansion without major refactoring.
- **Value objects** for `TaxNumber` and `Address` centralize validation and ensure domain invariants are always maintained.
- Applying **Clean Architecture** principles improves **testability**, **scalability**, and **maintainability**, ensuring long-term sustainability of the solution.
- The design is ready for seamless integration with **Vessel Operations** bounded contexts.
- - The application layer now fully enforces REST semantics and domain invariants, ensuring predictable behavior and improving integration reliability with external systems.
- By separating occupancy logic, dock associations, and validation into distinct methods, the domain is prepared for future extensions such as real-time cargo tracking or predictive capacity forecasting.