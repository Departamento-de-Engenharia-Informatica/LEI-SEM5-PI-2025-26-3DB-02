# US 2.2.11 – As a Logistics Operator, I want to register and manage operating staff members, so that the system accurately reflects staff availability and ensures that only qualified personnel are assigned to resources during scheduling.

## 1. Context

The goal of this user story is to design and implement an Operational Staff Management feature in the APBA Smart Port web application, 
following DDD (Domain-Driven Design) principles.
This feature enables logistics operators to **create, update, deactivate/reactivate, and manage operational staff members**, 
ensuring that staff availability, qualifications, and operational windows are properly tracked. 
Accurate staff data is critical for resource assignment, scheduling operations, and compliance with port operational requirements.

### 1.1 List of issues
 
#### Analysis:
- Identify the key domain concepts: `OperationalStaff`, `MecanographicNumber`, `Qualifications`, `AvailabilityType`, `Shift`.
- Define entities, value objects, aggregates, and domain services for staff registration, updates, deactivation/reactivation, and search/filter functionality.
- Ensure the system supports searching and filtering by id, name, status, and qualifications.
- Maintain historical data for audit purposes to comply with AC 2.2.11.2.

### Design:

- Map the **Operational Staff Aggregate** and its relationships with resources, availability, qualifications, and shifts.
- Define repository interfaces and application services for all CRUD operations on staff members.
- Implement security/authorization rules to restrict management to Logistics Operators.

### Implement:
- Implement `OperationalStaff` entity and related value objects (`MecanographicNumber`, `PhoneNumber`, `Email`, `Name`). 
- Implement application services for **create, update, deactivate/reactivate**, and query operations.
- Implement repository interfaces and support for search/filtering by the defined criteria.

### Test:
- Implement unit tests for invariants: unique ID, valid qualifications, availability rules. 
- Implement integration tests to verify search/filter, update, and deactivate/reactivate workflows.

## 2. Requirements

The system must allow logistics operators to manage operational staff effectively, maintaining accurate availability, 
qualifications, and historical audit data.

**US 2.2.11** – As a Logistics Operator, I want to register and manage operating staff members, so that the system accurately 
reflects staff availability and ensures that only qualified personnel are assigned to resources during scheduling.

**Acceptance Criteria:**

- US 2.2.11.1 – Each staff member must have a unique mecanographic number (ID), short name, contact details (email, phone), 
qualifications, operational window, and current status (e.g., available, unavailable).
- US 2.2.11.2 - Staff details must be updated while preserving historical data.
- US 2.2.11.3 – Deactivation/reactivation must not delete staff data, preserving it for audit and historical planning purposes.
- US 2.2.11.4 – Staff members must be searchable and filterable by id, name, status, and qualifications.

**Dependencies/References:**

- Related to Resource Aggregate: resources must only be assigned to qualified and available staff.
- Related to Shift & Availability Aggregates: operational windows and unavailability periods affect scheduling.

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities / Aggregates:**
- **OperationalStaff** – Aggregate Root representing an operational staff member.
- **Qualifications** – Entity representing staff skills and certifications.

**Value Objects:**
- **MecanographicNumber** – Unique staff identifier.
- **Name** – Staff full name.
- **PhoneNumber / Email** – Contact information.
- **Shift** - Work schedule window.
- **AvailabilityType / UnavailabilityWindow** - Staff availability and unavailability periods.

**Relationships:**
- `OperationalStaff` has one `MecanographicNumber`, one `Name`, one `Email`, one `PhoneNumber`.
- `OperationalStaff` has zero or more `Qualifications` and `Shift`s.
- `OperationalStaff` has one AvailabilityType, which may have zero or more `UnavailabilityWindow`s.
- `Resource` may be managed by one `OperationalStaff`.                                                                                                                                  |

## 4. Design

### 4.1. Realization

The `OperationalStaff` aggregate is responsible for all staff management operations including register, update, and deactivate/reactivate.

- Aggregate Root: `OperationalStaff`
- Value Objects: `MecanographicNumber`, `Name`, `PhoneNumber`, `CitizenId`, `Email`, `Shift`
- References: `Qualifications`, `AvailabilityType`, `UnavailabilityWindow`
- Repository: `IOperationalStaffRepository`
- Application Service: `OperationalStaffAppService`

#### 4.1.1. Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.1.2. Sequence Diagram

![SSD - Register Staff Member](svg/sequence-diagram1.svg)

![SSD - Update Staff Member](svg/sequence-diagram2.svg)

![SSD - Deactivate/Reactivate Staff Member](svg/sequence-diagram3.svg)

### 4.2. Applied Patterns

To maintain a modular, scalable, and testable design for Operational Staff Management, we applied the following design patterns:
- **Aggregate Root**: `OperationalStaff` is the aggregate root that encapsulates all business rules related to staff identity, qualifications, availability, and operational windows.
- **Repository Pattern**: `IOperationalStaffRepository` abstracts data access, allowing queries and persistence without coupling to a specific database implementation.
- **Service Layer**: `OperationalStaffAppService` encapsulates all staff-related operations such as registration, update, and deactivation/reactivation.
- **Policy-based Authorization**: Although the write model is the `VesselVisit` aggregate, queries are optimized to fetch only necessary attributes for listing (status, dock assignment, representative, submission date).
- **Specification / Query Objects**: For filtering and searching staff members by id, name, status, or qualifications.

### 4.3. Acceptance Tests

**Test 1:** *Register Staff Member*

**Refers to US 2.2.11.1** - Verifies that a new staff member is created with all mandatory fields and a unique mecanographic number.

```
[Fact]
public void EnsureStaffIsRegisteredCorrectly()
{
    var details = new StaffDTO { Id = "MS123", Name = "Alice Smith", Email = "alice@port.com", PhoneNumber="123456789" };
    var staff = service.RegisterStaff(details);
    staff.Id.Number.Should().Be("MS123");
    staff.Name.FirstName.Should().Be("Alice");
}
````

**Test 2:** *Update Staff Details*

**Refers to US 2.2.11.2** - Ensures staff details are updated while preserving historical data.

```
[Fact]
public void UpdateStaffDetails_ShouldUpdateFields()
{
    var staff = Seed.OperationalStaff("MS124");
    service.UpdateStaff(staff.Id, new StaffDTO { Email="newemail@port.com" });
    staff.Email.Email.Should().Be("newemail@port.com");
}
````

**Test 3:** *Deactivate / Reactivate Staff*

**Refers to US 2.2.11.3** - Ensures deactivation does not delete data and reactivation restores staff to ACTIVE status.

```
[Fact]
public void StaffDeactivateAndReactivate()
{
    var staff = Seed.OperationalStaff("MS125");
    service.DeactivateStaff(staff.Id);
    staff.Availability.Should().Be(AvailabilityType.INACTIVE);
    service.ReactivateStaff(staff.Id);
    staff.Availability.Should().Be(AvailabilityType.ACTIVE);
}
```

**Test 4:** *Search and Filter Staff*

**Refers to US 2.2.11.4** - Verifies filtering by ID, Name, Status, and Qualifications.

```
[Fact]
public void SearchByNameAndQualification()
{
    var staff = Seed.OperationalStaff("MS126", name:"Bob");
    staff.Qualifications.Add(Seed.Qualification("Forklift"));
    var result = service.Search(name:"Bob", qualifications: new[]{ "Forklift" });
    result.Should().Contain(s => s.Id.Number == "MS126");
}
```

## 5. Implementation

The implementation of the **Operational Staff Management** feature follows DDD and Clean Architecture principles, directly reflecting the design.

For the **Operational Staff Management** context, the main components are structured as follows:

- Entities (`Entities`): Domain objects with identity and lifecycle, such as `OperationalStaff` and `Qualifications`.
- Value Objects (`ValueObjects`): Immutable objects without identity, such as `MecanographicNumber`, `Name`, `PhoneNumber`, `Email`, `Shift` and `UnavailabilityWindow`.  
- Repositories (`Repositories`): Abstractions for data access, such as `IOperationalStaffRepository`, for CRUD operations and search/filtering.
- Services (`Services`): Classes that implement business logic which does not naturally belong to a single entity, such as `OperationalStaffAppService` for all staff-related operations.

### 5.1 Implementation Evidence

- The `OperationalStaff` entity was implemented as an `AggregateRoot`, enforcing unique mecanographic number and domain invariants.
- The `MecanographicNumber` and `Name` value objects ensure uniqueness and immutability.
- The `OperationalStaffAppService` coordinates register, update, deactivate/reactivate operations and manages repository interaction.
- Repository interfaces are defined using dependency inversion for easy integration with **Entity Framework Core** or any persistence framework.
- Comprehensive **unit tests** validate invariants, search/filter logic, and status transitions.
- Domain annotations and conventions such as `[AggregateRoot]`, `[Entity]`, and `[ValueObject]` are followed to clearly distinguish responsibilities and support future extensibility.

## 6. Integration/Demonstration

The Operational Staff Management feature integrates seamlessly through well-defined service layers.

### 6.1 Integration with Other Layers

- The **Domain Layer** encapsulates all business logic and domain invariants for staff management.
- The **Application Layer** orchestrates operations through OperationalStaffAppService.
- The **Web Layer (ASP.NET Controllers)** provides endpoints for **register, update, deactivate/reactivate, search/filter**.

```C#
[Controller] --> [Application Service] --> [Domain Entity / Service] --> [Repository] --> [Database]
```

This separation enables:
- Easier testing and mocking of staff operations. 
- Future replacement of infrastructure without affecting core logic.
- Reuse of the domain layer in other contexts (e.g., CLI tools, APIs, background services)

### 6.2 Demonstration

To demonstrate the functionality of the Staff Management feature:

- The domain diagram (`operationalstaff-domain-model.puml`) can be rendered using **PlantUML** to visualize entities, value objects, and relationships. 
- Sequence diagrams illustrate key workflows for **registering, updating, and deactivating/reactivating staff**.
- Functional demonstrations are provided via API endpoints such as:
  - `POST /api/staff` - Register a staff member
  - `PUT /api/staff/{id}` - Update staff details
  - `PATCH /api/staff/{id}/status` - Deactivate or Reactivate staff
  - `GET /api/staff` - Search/filter by id, name, status, qualifications
These use cases validate that the implemented domain model supports the system’s business requirements and operational workflows.

## 7. Observations

- The **Operational Staff Management Domain Model** was designed to be modular, extensible, and aligned with DDD principles.
- Defining `MecanographicNumber` as a value object ensures uniqueness and immutability.
- Separating **business logic** for register, update, and deactivate/reactivate into the application service improves maintainability.
- **Search and filter** logic is decoupled from persistence, supporting future scalability.
- The solution is ready for integration with **Resource Scheduling, Port Operations, and Availability Management**.
- Deactivation/reactivation preserves historical data for audit purposes, ensuring compliance with operational rules.