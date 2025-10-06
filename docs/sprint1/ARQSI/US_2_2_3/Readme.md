# US 2.2.3 – As Port Operations Officer, I want to register and update docks with identifiers, location, and characteristics to reflect and manage the port’s docking capacity.

## 1. Context

The goal of this user story is to design and implement a Dock Management feature in the APBA
Smart Port web application, following **DDD (Domain-Driven Design)** principles.
This feature enables the registration, update, and management of docks within the port, 
including their identifiers, physical characteristics, locations, and compatibility with 
vessel types.
The dock data will be fundamental for vessel scheduling, berth allocation, and operational 
planning.

### 1.1 List of issues
 
#### Analysis:
- Identify the key domain concepts: **Dock**, **Location**, **VesselType**, and **Dock characteristics**. 
- Define entities, value objects, aggregates, and domain services relevant to dock management. 
- Ensure that the solution supports filtering and searching by **name**, **vessel type**, and **location**.

### Design:

- Map the **Dock Aggregate** and its relationships with other domain objects. 
- Design the `Location` value object to precisely represent the dock’s physical position. 
- Define repository interfaces and query services for dock search.s.

### Implement:
- Implement the Dock aggregate, `Location` value object, and repository in C#. 
- Implement application services for dock registration and updates. 
- Implement query services for searching and filtering.

### Test:
- Implement unit tests to validate business rules and invariants. 
- Implement integration tests to verify repository queries and filtering.

## 2. Requirements

The system must allow port officers to register and update docks with all required attributes,
ensuring they can be efficiently managed and queried.

**US 2.2.3** – As Port Operations Officer, I want to register and update docks with identifiers, location, and characteristics to reflect and manage the port’s docking capacity

**Acceptance Criteria:**
- **AC1** – A dock record must include a **unique identifier**, name/number, location within the port, and physical characteristics (length, depth, max draft). 
- **AC2** – The officer must specify the **vessel types allowed** to berth at the dock. 
- **AC3** – Docks must be **searchable** and **filterable** by name, vessel type, and location.
- **AC4** – The system must validate dock identifiers and return `400 Bad Request` if any required field is invalid.
- **AC5** – The system must prevent registration of docks with duplicate identifiers and return a `409 Conflict`.
- **AC6** – The system must return `404 Not Found` if an update is attempted on a dock that does not exist.

**Dependencies/References:**
- Related to **Vessel Aggregate**: vessel types must exist before assigning them to docks. 
- Depends on **Port Operations Module**: future vessel visit scheduling will use dock information. 
- Related to **Availability Aggregate**: future maintenance or availability states may affect dock usage.

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities:**
- `Dock` – Aggregate Root representing a berth within the port. 
- `VesselType` – Defines compatible vessel categories.
- `StorageArea` – The area to store the merchandise that berths in the dock.

**Value Objects:**
- `Location` – Defines where the dock is physically located (port, terminal, berth).

**Relationships:**
- A `Dock` has one Location. 
- A `Dock` allows one or more VesselTypes.                                                                                                                                     |

## 4. Design

### 4.1. Realization

The Dock Aggregate is responsible for managing all dock-related data and behavior.

- Aggregate Root: `Dock`
- Value Object: `Location`
- References: `VesselType`
- Repository: `IDockRepository`
- Query Service: `DockCatalogService`

### 4.2. Diagrams
#### 4.2.1. Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.2.2. Sequence Diagram

![SSD - Register Dock](svg/sequence-diagram1.svg)

![SSD - Update Dock](svg/sequence-diagram2.svg)

### 4.3. Applied Patterns

To maintain a modular, scalable and testable design, we apply the following design patterns:
- **Factory Method**: Used in the static `Dock.Create(...)` constructor to guarantee consistency and enforce validation rules when initializing a Dock. 
- **Repository**: `IDockRepository` abstracts persistence, ensuring separation between the domain layer and the database (e.g., EF Core). 
- **Service Layer**: `DockAppService` encapsulates application logic (register/update/search) without polluting domain entities. 
- **Aggregate Root**: `Dock` acts as the aggregate root, ensuring that only it can manage its invariants (location, vessel types, physical characteristics).

### 4.4. Acceptance Tests

**Test 1:** *Prevent creation of a dock with invalid dimensions*

**Refers to AC1** - Docks must always have valid physical characteristics.

```csharp
[Fact]
public void EnsureDockCannotBeCreatedWithNegativeDepth()
{
    var loc = new Location("Port A", "Terminal 1", "B01");

    Assert.Throws<ArgumentException>(() =>
        Dock.Create("DCK-01", "Main Dock", loc, 300f, -5f, 12f, new[] { 1f })
    );
}
````

**Test 2:** *Ensure a dock must have at least one allowed vessel type*

**Refers to AC2** - Officers must specify vessel types that can berth at the dock.

```csharp
[Fact]
public void EnsureDockRequiresAtLeastOneAllowedVesselType()
{
    var loc = new Location("Port A", "Terminal 1", "B02");

    Assert.Throws<ArgumentException>(() =>
        Dock.Create("DCK-02", "Secondary Dock", loc, 250f, 10f, 8f, Enumerable.Empty<float>())
    );
}
````

**Test 3:** *Ensure dock can be updated with new valid data*

**Refers to AC1 and AC2** - Docks must support updates while enforcing invariants.

```csharp
[Fact]
public void EnsureDockCanBeUpdatedCorrectly()
{
    var loc = new Location("Port A", "Terminal 1", "B03");
    var dock = Dock.Create("DCK-03", "Update Dock", loc, 200f, 8f, 6f, new[] { 1f });

    var newLoc = new Location("Port A", "Terminal 2", "B04");
    dock.Update("Updated Dock", newLoc, 220f, 9f, 7f, new[] { 1f, 2f });

    Assert.Equal("Updated Dock", dock.Name);
    Assert.Equal("Terminal 2", dock.Location.TerminalName);
    Assert.Contains(2f, dock.AllowedVesselTypeIds);
}
```

## 5. Implementation

The implementation of the **Dock Management Domain Model** was based on 
Domain-Driven Design (DDD) principles, directly reflecting the structure 
and relationships defined during the design phase.
The domain layer is organized into Bounded Contexts to ensure clear separation 
of concerns and high maintainability.

For the **Dock Management** context, the main components are structured as follows:

- Entities (`Entities`): Domain objects with identity and lifecycle, such as `Dock`, `VesselType`, and `StorageArea`. 
- Value Objects (`ValueObjects`): Immutable objects without identity, used to represent concepts like `Location` and `DockCharacteristics`. 
- Repositories (`Repositories`): Abstractions for data access, such as `IDockRepository`, enabling persistence without coupling to the database layer. 
- Services (`Services`): Classes that implement business logic which does not naturally belong to a single entity, such as `DockAppService` for registering, updating, and querying docks.

### 5.1 Implementation Evidence

- The `Dock` entity was implemented as an `AggregateRoot`, enforcing domain invariants such as required location, physical characteristics, and allowed vessel types. 
- The `Location` value object ensures that each dock is uniquely identified within a port by its `portName`, `terminalName`, and `berthCode`. 
- **DockAppService** – Coordinates all application logic for the Dock aggregate:
    - `RegisterAsync` – Creates a new dock after validating uniqueness (`409 Conflict`) and domain invariants.
    - `UpdateAsync` – Updates dock details and returns `404 Not Found` if the dock does not exist.
    - `SearchAsync` – Provides filtering capabilities by name, vessel type, and location.
- Repository interfaces (e.g., `IDockRepository`) were defined using dependency inversion, allowing integration with persistence frameworks like **Entity Framework Core**. 
- Comprehensive **unit tests** were written using xUnit to validate entity invariants, repository behaviors, and service operations. 
- Domain annotations and conventions such as `[AggregateRoot]`, `[ValueObject]`, and `[Entity]` are followed to clearly distinguish responsibilities and support future extensibility.

## 6. Integration/Demonstration

The Dock domain was designed to integrate seamlessly with the rest of the system through well-defined interfaces and service layers, enabling easy testing, extension, and maintenance.

### 6.1 Integration with Other Layers

- The Domain Layer is **decoupled** from infrastructure and presentation concerns. All communication with the database is handled through repository interfaces (`IDockRepository`), which are implemented in the Infrastructure Layer using **Entity Framework Core**. 
- The **Application Layer** orchestrates the domain logic by calling domain services such as `DockAppService`, ensuring that business rules remain encapsulated within the domain. 
- The **Web Layer (ASP.NET Controllers)** interacts with the application services to expose endpoints for creating, updating, and querying docks, ensuring a clear separation between HTTP handling and business logic.

```csharp
[Controller] --> [Application Service] --> [Domain Entity / Service] --> [Repository] --> [Database]
```

This separation enables:
- Easier testing and mocking of domain behavior. 
- Future replacement of infrastructure components without impacting core logic. 
- Reuse of the domain layer in other contexts (e.g., CLI tools, APIs, background services)

**REST compliance:**
- `201 Created` with `Location` on successful creation.
- `200 OK` on successful update.
- `204 No Content` if no changes are required.
- `400 Bad Request` for invalid input.
- `404 Not Found` for missing docks.
- `409 Conflict` for duplicate identifiers.
- `503 Service Unavailable` for infrastructure errors.
- All errors follow the `ProblemDetails` specification.

### 6.2 Demonstration

To demonstrate the functionality of the Dock Management Domain Model:

- The domain diagram (`dock-domain-model.puml`) can be rendered using **PlantUML** to visualize entities, value objects, and relationships. 
- Sequence diagrams illustrate key workflows, such as **registering a new dock** or **updating allowed vessel types**. 
- Functional demonstrations are provided via API endpoints such as:
  - `POST /api/docks` – Register a new dock 
  - `PUT /api/docks/{id}` – Update dock details 
  - `GET /api/docks` – Search and filter docks by name, vessel type, or location
These use cases validate that the implemented domain model supports the system’s business requirements and operational workflows.

## 7. Observations

- The **Dock Management Domain Model** was designed to be **modular**, **extensible**, and **aligned with DDD principles**, allowing new features — such as scheduling arrivals or capacity planning — to be added with minimal changes. 
- Defining **Location** as a value object ensured consistency and immutability across the system, while keeping `Dock` as the aggregate root allowed it to maintain all domain invariants. 
- Separating the **allowed vessel types** and physical characteristics logic from persistence concerns simplified future changes and improved maintainability. 
- Applying **Clean Architecture** principles improved testability and reduced coupling between layers, ensuring that the domain can evolve independently of the UI or infrastructure. 
- The solution is ready for future integration with other bounded contexts such as **Vessel Management** and **Port Operations**, facilitating a cohesive and scalable system design.