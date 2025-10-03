# US 2.2.10 – As a Shipping Agent Representative, I want to view the status of all my submitted Vessel Visit Notifications, so that I am always informed about the decisions of the Port Authority.

## 1. Context

The goal of this user story is to design and implement a Vessel Visit Notification (VVN) Status & Tracking feature in 
the APBA Smart Port web application, following DDD (Domain-Driven Design) principles. 
This feature enables shipping agent representatives to view, search and filter all VVNs submitted by themselves and 
by colleagues from the same organization, including their current workflow status, assigned dock when approved, 
and rejection reason when rejected. This status data will be fundamental for operational coordination, berth preparation, 
and timely document handling.

### 1.1 List of issues
 
#### Analysis:
- Identify the key domain concepts: VesselVisitNotification (VVN), VvnStatus, Dock, Representative, Organization. 
- Define entities, value objects, aggregates, and domain services relevant to reading/listing VVN status (CQRS-friendly). 
- Ensure that the solution supports filtering and searching by vessel, status, representative and time (submitted/updated).

### Design:

- Map the **VVN Aggregate** and its relationships with other domain objects; 
- Add a read model/projection (`VvnListingView`) for fast queries.
- Define repository/query interfaces for VVN search (organization-scoped) and details drill‑down. 
- Define security/authorization rules so that a representative can view their own VVNs and those from the **same organization only**.

### Implement:
- Implement the projection updater (event handlers) to maintain `VvnListingView` on VVN lifecycle events 
(created, updated, submitted, approved, rejected). 
- Implement application query services for listing, filtering, pagination, and details retrieval. 
- Implement API controllers/endpoints and request/response DTOs.

### Test:
- Implement unit tests to validate projection updates and query filtering. 
- Implement integration tests to verify authorization scoping, pagination, and sorting.

## 2. Requirements

The system must allow shipping agent representatives to view the status of all relevant VVNs (their own and those from 
colleagues in the same organization), with clear visibility of approval decisions and reasons, and with robust search and filtering.

**US 2.2.10** – As a Shipping Agent Representative, I want to view the status of all my submitted Vessel Visit Notifications 
(in progress, pending, approved with current dock assignment, or rejected with reason), so that I am always informed 
about the decisions of the Port Authority.

**Acceptance Criteria:**

- US 2.2.10.1 – Each VVN record must show a status among: `IN_PROGRESS`, `SUBMITTED` (approval pending), `APPROVED`, `REJECTED`.
- US 2.2.10.2 – When **APPROVED**, the record must include the current dock assignment (code/name).
- US 2.2.10.3 – When **REJECTED**, the record must include the rejection reason entered by the officer.
- US 2.2.10.4 - VVNs must be **searchable** and **filterable** by **vessel (name/IMO), status, representative, and time (submitted/updated interval)**.
- US 2.2.10.5 - A representative can view VVNs **submitted by any representative of the same organization**.

**Dependencies/References:**

- Related to **Officer Decisions** (US 2.2.7): approvals/rejections produce the data shown here.
- Related to **VVN Authoring** (US 2.2.8 & US 2.2.9): creation, updates, and submissions feed this listing.
- Related to **Vessel Records** (US 2.2.2): IMO/name search relies on vessel identity.

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities:**
- **VesselVisit** – Represents a vessel visit notification, including ETA, ETD, specialRequirements, and justification.
- **Dock** – Represents the berth to which a vessel may be assigned when approved.
- **ShippingAgentRepresentative** – Represents the shipping agent who submits the VesselVisit.
- **ShippingAgentOrg** – Represents the shipping agent’s organization that the representative belongs to.

**Value Objects:**
- **Status** – Enum representing the current state of a VesselVisit: IN_PROGRESS, APPROVED, REJECTED.
- **Location** – Represents the physical location of a dock (terminalName and berthCode).
- **Name, CitizenId, PhoneNumber, Email** – Used to identify and contact representatives or crew members.

**Relationships:**
- A VesselVisit has one Status.
- An approved VesselVisit is assigned to a Dock.
- A VesselVisit is created by a ShippingAgentRepresentative, who belongs to a ShippingAgentOrg.
- A Dock may have associated VesselTypes and is located at a Location.                                                                                                                                   |

## 4. Design

### 4.1. Realization

The VesselVisit aggregate is responsible for maintaining all vessel visit-related data, including status, 
assigned dock (if approved), and justification (if rejected).

- Aggregate Root: `VesselVisit`
- Value Object: `Status`, `Location`, `Name`, `CitizenId`, `PhoneNumber`, `Email`
- References: `Dock`, `ShippingAgentRepresentative`, `ShippingAgentOrg`
- Repository: `IVesselVisitRepository`
- Query Service: `VesselVisitQueryService` (for listing, filtering, and detail retrieval)

#### 4.1.1. Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.1.2. Sequence Diagram

![SSD - List VesselVisits](svg/sequence-diagram1.svg)

### 4.3. Applied Patterns

To maintain a modular, scalable and testable designfor the VVN status feature, we apply the following patterns:
- **Repository / Specification**: `VesselVisitRepository` abstracts data access and supports queries with filters (status, vessel name/IMO, representative, date range).
- **Service Layer**: `VesselVisitQueryService` encapsulates listing, filtering, and pagination logic while enforcing organization scoping.
- **Policy-based Authorization**: Ensures that a representative can only view their own VVNs and those of the same organization.
- **Read-optimized Query Model**: Although the write model is the `VesselVisit` aggregate, queries are optimized to fetch only necessary attributes for listing (status, dock assignment, representative, submission date).

### 4.4. Acceptance Tests

**Test 1:** *Show assigned dock when approved*

**Refers to US 2.2.10.2** - Approved VVNs must include assigned dock.

```
[Fact]
public void EnsureAssignedDockIsShownWhenApproved()
{
    var rep = Seed.ShippingAgentRepresentative(orgId);
    var dock = Seed.Dock(code: "DCK-01", name: "Dock A1");
    var vvn = Seed.VesselVisit(rep, status: Status.APPROVED, assignedDock: dock);

    var results = VVNService.ListVVNs(rep.Id, orgId);

    results.Should().ContainSingle(v => v.Id == vvn.Id && v.AssignedDockName == "Dock A1");
}
````

**Test 2:** *Show rejection reason*

**Refers to US 2.2.10.3** - Rejected VVNs must display justification.

```
[Fact]
public void EnsureRejectionReasonIsShownWhenRejected()
{
    var rep = Seed.ShippingAgentRepresentative(orgId);
    var vvn = Seed.VesselVisit(rep, status: Status.REJECTED, justification: "Missing cargo manifest");

    var results = VVNService.ListVVNs(rep.Id, orgId);

    results.First(v => v.Id == vvn.Id).Justification.Should().Be("Missing cargo manifest");
}
````

**Test 3:** *Search/filter by vessel, status, representative, and time*

**Refers to US 2.2.10.4** - Listing supports all search filters.

```
[Theory]
[InlineData("IMO1234567")]
[InlineData("Ever Green")]
public void TextSearchMatchesImoOrVesselName(string query)
{
    var rep = Seed.ShippingAgentRepresentative(orgId);
    Seed.VesselVisit(rep, vesselName: "Ever Green", imo: "IMO1234567");

    var results = VVNService.ListVVNs(rep.Id, orgId, searchText: query);

    results.Should().NotBeEmpty();
}

[Fact]
public void FilterByRepresentativeWithinOrg()
{
    var rep = Seed.ShippingAgentRepresentative(orgId);
    Seed.VesselVisit(rep);

    var results = VVNService.ListVVNs(rep.Id, orgId, representativeId: rep.Id);

    results.Should().OnlyContain(v => v.RepresentativeId == rep.Id);
}

[Fact]
public void FilterByLastUpdatedRange()
{
    var rep = Seed.ShippingAgentRepresentative(orgId);
    Seed.VesselVisit(rep, updatedAt: new DateTimeOffset(2025,9,10,0,0,0,TimeSpan.Zero));

    var results = VVNService.ListVVNs(rep.Id, orgId,
        from: new DateTimeOffset(2025,9,1,0,0,0,TimeSpan.Zero),
        to:   new DateTimeOffset(2025,9,15,0,0,0,TimeSpan.Zero)
    );

    results.Should().NotBeEmpty();
}
```

## 5. Implementation

The implementation of the **Vessel Visit Notification (VVN) Status & Tracking** feature was based on Domain-Driven Design (DDD) principles, 
directly reflecting the structure and relationships defined in the domain model. The domain layer is organized into 
bounded contexts to ensure clear separation of concerns and high maintainability.

For the **VVN Status & Tracking** context, the main components are structured as follows:

- Entities (`Entities`): Domain objects with identity and lifecycle, such as `VesselVisit`, `Dock`, and `ShippingAgentRepresentative`, and `ShippingAgentOrg`. 
- Value Objects (`ValueObjects`): Immutable objects without identity, such as `Status`, `Name`, `Location`, `PhoneNumber`, `Email`, and `CitizenId`.  
- Repositories (`Repositories`): Abstractions for data access, such as `IVesselVisitRepository`, enabling queries and filtering without coupling to the database layer.
- Services (`Services`): Classes that implement business logic which does not naturally belong to a single entity, such as `VesselVisitQueryService` for listing, filtering, and pagination of VVNs.

### 5.1 Implementation Evidence

- The `VesselVisit` entity was implemented as an `AggregateRoot`, enforcing domain invariants such as current `Status`, `Dock` assignment, and representative association. 
- The `Dock` entity and `Location` value object ensure consistent representation of berth assignments for approved VVNs.
- The `DockAppService` coordinates use cases such as registration, update, and search while maintaining domain integrity. 
- The `VesselVisitQueryService` coordinates use cases such as listing VVNs, applying filters, and retrieving assigned dock information while maintaining domain integrity.
Repository interfaces (e.g., `IVesselVisitRepository`) were defined using dependency inversion, allowing integration with persistence frameworks like **Entity Framework Core**.
- Comprehensive **unit tests** were written using xUnit and FluentAssertions to validate status display, dock assignments, rejection justification, and filtering by representative, vessel, and time.
- Domain annotations and conventions such as `[AggregateRoot]`, `[Entity]`, and `[ValueObject]` are followed to clearly distinguish responsibilities and support future extensibility.

## 6. Integration/Demonstration

The VVN Status & Tracking feature was designed to integrate seamlessly with the rest of the system through well-defined interfaces and service layers, enabling easy testing, extension, and maintenance.

### 6.1 Integration with Other Layers

- The Domain Layer is **decoupled** from infrastructure and presentation concerns. All queries for listings are handled via repository interfaces (`IVesselVisitRepository`) and may use optimized database views or queries.
- The **Application Layer** orchestrates read operations by calling `VesselVisitQueryService`, ensuring that business rules, filtering, and organization scoping remain encapsulated.
- The **Web Layer (ASP.NET Controllers)** interacts with the application services to expose endpoints for listing VVNs and retrieving details, ensuring a clear separation between HTTP handling and business logic.

```C#
[Controller] --> [VesselVisitQueryService] --> [IVesselVisitRepository] --> [Database/View]
```

This separation enables:
- Easier testing and mocking of domain behavior. 
- Future replacement of infrastructure components without impacting core logic. 
- Reuse of the domain layer in other contexts (e.g., CLI tools, APIs, background services)

### 6.2 Demonstration

To demonstrate the functionality of the VVN Status & Tracking feature:

- The domain diagram (`vesselvisit-domain-model.puml`) can be rendered using **PlantUML** to visualize entities, value objects, and relationships. 
- Sequence diagrams illustrate key workflows, such as **listing VVNs**, **applying filters**, and **retrieving dock assignments** or **rejection reasons**.
- Functional demonstrations are provided via API endpoints such as:
  - `POST /api/vvns` – List and filter VVNs by vessel, status, representative, or time interval.
  - `PUT /api/vvns/{id}` – View details of a specific VVN, including dock assignment if approved or rejection justification if rejected.
These use cases validate that the implemented domain model supports the system’s business requirements and operational workflows.

## 7. Observations

- The **VVN Status & Tracking feature** was designed to be modular, extensible, and aligned with DDD principles, allowing future enhancements — such as dashboards, notifications, or integration with scheduling systems — to be added with minimal changes.
- Using the existing `Status` field in `VesselVisit` and the associated `Dock` ensures all necessary information is available.
- Organization scoping ensures representatives only see VVNs relevant to their organization, fulfilling the acceptance criteria (US 2.2.10.5).
- Applying **Clean Architecture** principles improves testability, reduces coupling, and ensures the domain can evolve independently of the UI or infrastructure.
- The solution is ready for future integration with other bounded contexts such as **Vessel Management** and **Port Operations**, facilitating a cohesive and scalable system design.