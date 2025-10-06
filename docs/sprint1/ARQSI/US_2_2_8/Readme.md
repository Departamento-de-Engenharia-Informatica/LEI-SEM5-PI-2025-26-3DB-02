# US 2.2.8 – As Shipping Agent Representative, I want to submit vessel visit notifications with cargo manifest and crew data to schedule berthing and operations.

## 1. Context

This user story adds the **Vessel Visit Notification** capability to the 
APBA Smart Port web application, aligned with **DDD**. It enables shipping agents 
to submit a preliminary notification, attach **cargo manifest** details (including containers),
optionally provide **crew information** for security compliance, and manage the 
**lifecycle** of a visit (from *in progress* to *submitted* for approval).
The feature will feed downstream processes: dock assignment, resource planning, 
and security screening.

### 1.1 List of issues

#### Analysis
- Identify key domain concepts: **VesselVisit**, **CargoManifest**, **Container**, **CrewMember**, **VisitStatus**.
- Define aggregates and value objects, validation of ISO **6346:2022** container IDs, and rules for **crew info** when needed (e.g., security protocols).
- Allow **mutable** draft state: **IN_PROGRESS**, and transition to **SUBMITTED** when complete.

#### Design
- Map the **Vessel Visit Aggregate** and its relationships to **CargoManifest**, **Container**, **Vessel**, **Dock** (later).
- Define `ContainerID` VO with **ISO 6346:2022** validation.
- Define repository and application services for **create/update/submit** flows.

#### Implement
- Implement aggregate(s) and VOs in **C#**.
- Implement `VesselVisitAppService` for orchestration (create, update, attach manifest, attach crew, submit).
- Implement query service for listing/searching visits by status, vessel, ETA, agent.

#### Test
- Unit tests for **ISO 6346** validation, required fields, and **state transitions**.
- Integration tests for repository queries and **in-progress → submitted** workflow.

## 2. Requirements

The system must allow port officers to register and update docks with all required attributes,
ensuring they can be efficiently managed and queried.

**US 2.2.8** – As Shipping Agent Representative, I want to submit vessel visit notifications with cargo manifest and crew data to schedule berthing and operations.

**Acceptance Criteria:**
- **AC1** - Cargo manifest data for unloading and/or loading is included.
- **AC2** - All referenced container identifiers comply with **ISO 6346:2022**.
- **AC3** - Crew info (name, citizen id, nationality) may be requested for security compliance (e.g., certain cargo types or flags).
- **AC4** - Visit notifications may be **IN_PROGRESS** when incomplete, to be updated later.
- **AC5** - When complete and ready for approval, the agent changes the state to **SUBMITTED** (immutable past edits except via amendments rules).
- **AC6** – The system must reject submission (`409 Conflict`) if required data (manifest, containers, or crew when required) is missing.
- **AC7** – The system must reject invalid state transitions (e.g., SUBMITTED → IN_PROGRESS) with `400 Bad Request`.
- **AC8** – The system must return `404 Not Found` if a visit ID does not exist when updating or submitting.

**Dependencies/References:**
- **Vessel Aggregate** (Vessel, VesselType, IMO).
- **Cargo Manifest Aggregate** (CargoManifest, Container, CargoType).
- **Availability/Dock** (future assignment after submission/approval).
- **Compliance/Security** policies (may drive crew-data requirement).

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities:**
- **`VesselVisit` (Aggregate Root)**: ETA/ETD, status, agent, references to cargo manifest and crew list.
- **`CargoManifest` (Entity)**: description, direction (Load/Unload/Both), containers.
- **`Container` (Entity)**: description, `ContainerID` (VO).

**Value Objects:**
- **ContainerID**: `value: string` (must satisfy **ISO 6346:2022**).
- **`Name`, `Email`, `PhoneNumber`**.
- **BasicInformation**: information from the captain and other members of the ship.
- **IMO** (VO), **Location** (VO) – provided by other aggregates.

**Relationships:**
- A `VesselVisit` **has one** `CargoManifest`.
- A `CargoManifest` **has many** `Container`.
- A `VesselVisit` references a `Vessel` (por IMO).                                                                                                                                     |

## 4. Design

### 4.1. Realization

The Dock Aggregate is responsible for managing all dock-related data and behavior.

- **Aggregate Root**: `VesselVisit`
- **Entities/VOs**: `CargoManifest`, `Container(ContainerID)`, `CrewMember`
- **Repository**: `IVesselVisitRepository`
- **Query Service**: `VesselVisitQueryService`
- **Application Service**: `VesselVisitAppService`

### 4.2. Diagrams
#### 4.2.1. Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.2.2. Sequence Diagram

![SSD - Register Vessel Visit](svg/sequence-diagram1.svg)

![SSD - Attach and Submit Vessel Visit](svg/sequence-diagram2.png)

### 4.3. Applied Patterns

To maintain a modular, scalable and testable design, we apply the following design patterns:
- **Aggregate Root**: controls state transitions and invariants. 
- **Value Object**: encapsulates ISO 6346 validation. 
- **Repository**: abstracts persistence (EF Core). 
- **Application Service**: coordinates create/update/submit and cross-aggregate checks. 
- **Policy/Domain Service**: determines `CrewRequired` based on cargo/security rules.

### 4.4. Acceptance Tests

**Test 1:** *Reject invalid container ID*

**Refers to AC2** - All referenced container identifiers comply with **ISO 6346:2022**.

```csharp
[Fact]
public void Rejects_Invalid_Iso6346_ContainerId()
{
    Assert.Throws<ArgumentException>(() => new Container(new ContainerId("ABC1234567X")));
}
````

**Test 2:** *Draft allows incomplete data*

**Refers to AC4** - Visit notifications may be **IN_PROGRESS** when incomplete, to be updated later.

```csharp
[Fact]
public void Can_Create_Draft_Visit_Without_Manifest_Or_Crew()
{
    var visit = VesselVisit.CreateDraft("AGENT-01", "IMO1234567", DateTime.UtcNow.AddDays(2), null, crewRequired:false);
    Assert.Equal(VisitStatus.IN_PROGRESS, visit.Status);
    Assert.Null(visit.Manifest);
    Assert.Empty(visit.Crew);
}
````

**Test 3:** *Submit requires manifest with containers*

**Refers to AC1 and AC5** - Cargo manifest data for unloading and/or loading is included.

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

- **Domain Layer**: `VesselVisit`, `CargoManifest`, `Container(ContainerId)`, `CrewMember`, `VisitStatus`, `Iso6346Validator`. 
- **Application Layer**: `VesselVisitAppService` with methods:
    - `CreateDraftAsync(CreateVisitCommand)` – Creates a draft visit (`201 Created`).
    - `PutManifestAsync(VisitId, UpsertManifestCommand)` – Attaches or updates cargo manifest (`200 OK` or `404 Not Found`).
    - `PutCrewAsync(VisitId, ReplaceCrewCommand)` – Replaces crew data (`200 OK` or `400 Bad Request` if invalid).
    - `SubmitAsync(VisitId)` – Submits visit for approval (`200 OK`, `409 Conflict` if missing data, `400 Bad Request` for invalid state).
- **Infrastructure Layer**: EF Core mappings, repositories. 
- **Web Layer**: Controllers for POST/PUT actions.

### 5.1 Implementation Evidence

```csharp
public sealed class VesselVisitConfig : IEntityTypeConfiguration<VesselVisit>
{
public void Configure(EntityTypeBuilder<VesselVisit> b)
{
b.ToTable("VesselVisits");
b.HasKey(v => v.Id);
b.Property(v => v.AgentOrgId).IsRequired().HasMaxLength(64);
b.Property(v => v.VesselImo).IsRequired().HasMaxLength(16);
b.Property(v => v.ETA).IsRequired();
b.Property(v => v.Status).HasConversion<string>().IsRequired();

        b.HasOne(v => v.Manifest).WithOne().HasForeignKey<CargoManifest>("VesselVisitId");
        b.OwnsMany(v => v.Crew, cb =>
        {
            cb.ToTable("VesselVisitCrew");
            cb.WithOwner().HasForeignKey("VesselVisitId");
            cb.Property<Guid>("Id");
            cb.HasKey("Id");
            cb.Property(p => p.Name).IsRequired().HasMaxLength(128);
            cb.Property(p => p.CitizenId).IsRequired().HasMaxLength(64);
            cb.Property(p => p.Nationality).IsRequired().HasMaxLength(64);
        });
    }
}

public sealed class CargoManifestConfig : IEntityTypeConfiguration<CargoManifest>
{
public void Configure(EntityTypeBuilder<CargoManifest> b)
{
b.ToTable("CargoManifests");
b.HasKey(m => m.Id);
b.Property(m => m.Description).HasMaxLength(256);
b.Property(m => m.Direction).IsRequired().HasMaxLength(16);

        b.OwnsMany(typeof(Container), "_containers", nav =>
        {
            nav.ToTable("ManifestContainers");
            nav.WithOwner().HasForeignKey("CargoManifestId");
            nav.Property<Guid>("Id");
            nav.HasKey("Id");

            nav.OwnsOne<ContainerId>("ContainerId", ci =>
            {
                ci.Property(p => p.Value).HasColumnName("ContainerId").IsRequired().HasMaxLength(11);
            });
            nav.Property<string?>("Description");
        });
    }
}
```

## 6. Integration/Demonstration

The Dock domain was designed to integrate seamlessly with the rest of the system through well-defined interfaces and service layers, enabling easy testing, extension, and maintenance.

### 6.1 Integration with Other Layers

- The Domain Layer is **decoupled** from infrastructure and presentation concerns. All communication with the database is handled through repository interfaces (`IDVesselVisitRepository`), which are implemented in the Infrastructure Layer using **Entity Framework Core**. 
- The **Application Layer** orchestrates the domain logic by calling domain services such as `VesselVisitAppService`, ensuring that business rules remain encapsulated within the domain. 
- The **Web Layer (ASP.NET Controllers)** interacts with the application services to expose endpoints for creating, updating, and querying Vessel Visits, ensuring a clear separation between HTTP handling and business logic.

```csharp
[Controller] --> [Application Service] --> [Domain Entity / Service] --> [Repository] --> [Database]
```

This separation enables:
- Easier testing and mocking of domain behavior. 
- Future replacement of infrastructure components without impacting core logic. 
- Reuse of the domain layer in other contexts (e.g., CLI tools, APIs, background services)

**REST compliance:**
- `201 Created` with a `Location` header on draft creation.
- `200 OK` on successful manifest or crew updates.
- `404 Not Found` if the vessel visit does not exist.
- `400 Bad Request` for invalid state transitions or malformed data.
- `409 Conflict` if submission is attempted without mandatory information.
- All error responses follow the `ProblemDetails` format for consistency.

### 6.2 Demonstration

To demonstrate the functionality of the Dock Management Domain Model:

- The domain diagram (`vesselVisit-domain-model.puml`) can be rendered using **PlantUML** to visualize entities, value objects, and relationships. 
- Sequence diagrams illustrate key workflows, such as **registering a new vessel visit**. 
- Functional demonstrations are provided via API endpoints such as:
  - `POST /api/vesselVisits` – Register a new Vessel Visit
  - `PUT /api/vesselVisits/{id}` – Update Vessel Visits details
These use cases validate that the implemented domain model supports the system’s business requirements and operational workflows.

## 7. Observations

- Draft-first workflow allows agents to incrementally populate data **(IN_PROGRESS)**. 
- Submission gate consolidates completeness checks (manifest present, containers valid by **ISO 6346**, crew present when required). 
- **CrewRequired** can be decided by a policy (e.g., HAZMAT cargo, port authority rules). 
- The model aligns with existing aggregates (`Vessel`, `Cargo Manifest`, `Container`, `VisitStatus`) and is ready to integrate with `Dock` allocation and Operations planning once approved.
- The domain model enforces a strict state machine: `IN_PROGRESS → SUBMITTED`. Reverse transitions are not allowed to preserve data integrity.
- Domain events (e.g., `VesselVisitSubmitted`) can be raised to trigger downstream processes like berth allocation and security checks.
- This user story establishes the foundation for future workflows such as berth assignment, cargo inspection, and automatic notifications to authorities.