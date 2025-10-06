# US 2.2.9 – As a Shipping Agent Representative, I want to change or complete a Vessel Visit Notification while it is still in progress, so that I can correct errors or withdraw requests if necessary.

## 1. Context

The goal of this user story is to design and implement a **Vessel Visit Notification (VVN) Editing & Completion** feature in the APBA Smart Port web application, following **Domain-Driven Design (DDD)** principles.  
This feature enables shipping agent representatives to **modify or complete a VVN** before it is submitted for approval, ensuring that all data is accurate and complete. It also allows representatives to **cancel a submitted VVN** if necessary, providing flexibility and control over the notification process.

This functionality is essential to guarantee that the information provided to the port authority is correct, reducing errors in docking schedules, improving coordination, and avoiding rejections due to incomplete or incorrect submissions.

### 1.1 List of Issues

#### Analysis:
- Identify key domain concepts: `VesselVisit`, `Status`, `ShippingAgentRepresentative`, `Dock`, `CargoManifest`, `CrewInformation`.
- Define entities, value objects, aggregates, and domain services that support editing and cancellation.
- Ensure that the solution allows editing of all mutable fields (ETA, ETD, cargo information, crew info, special requirements, etc.) while preserving identity invariants.

#### Design:
- Map the **VesselVisit Aggregate** with mutable fields.
- Implement domain methods for editing data and cancelling notifications.
- Enforce invariants: editing only allowed while `IN_PROGRESS`, cancellation possible when `SUBMITTED`.

#### Implement:
- Implement `VesselVisit.UpdateDetails()` to update fields during `IN_PROGRESS`.
- Implement `VesselVisit.Cancel()` to change status to `CANCELLED` if `SUBMITTED`.
- Expose application services and REST endpoints for editing and cancelling VVNs.

#### Test:
- Unit tests for field updates and state transitions.
- Integration tests to verify business rules (e.g., editing restrictions, cancellation conditions).

---

## 2. Requirements

The system must allow shipping agent representatives to **edit, complete, or cancel** a Vessel Visit Notification according to its status, ensuring the submission process remains accurate and flexible.

**US 2.2.9** – As a Shipping Agent Representative, I want to change or complete a Vessel Visit Notification while it is still in progress, so that I can correct errors or withdraw requests if necessary.

**Acceptance Criteria:**
- **AC1** – VVNs with status `IN_PROGRESS` must allow **editing of any field except the ID**.
- **AC2** – VVNs with status `IN_PROGRESS` can be updated and then **submitted** for approval.
- **AC3** – VVNs with status `SUBMITTED` cannot be edited, but can be **cancelled** by the representative.
- **AC4** – All changes and cancellations must be **logged with timestamp and representative ID**.
- **AC5** – After cancellation, the VVN status must change to `CANCELLED` and it should no longer be processed.

**Dependencies/References:**
- Related to **VVN Creation** (US 2.2.8): editing builds upon the initial creation workflow.
- Related to **VVN Approval** (US 2.2.7): rejected VVNs may be re-edited and resubmitted.
- Related to **VVN Status Tracking** (US 2.2.10): updated statuses and changes must be visible.

---

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### Conceptual Class List

**Entities:**
- `VesselVisit` – Represents a vessel visit notification with ETA, ETD, requirements, and current status.
- `ShippingAgentRepresentative` – Represents the agent responsible for creating and updating the VVN.

**Value Objects:**
- `Status` – Enum representing the current VVN state: `IN_PROGRESS`, `SUBMITTED`, `CANCELLED`, `APPROVED`, `REJECTED`.
- `Location` – Represents berth location information.
- `Name`, `Email`, `PhoneNumber` – Used to identify and contact representatives or crew members.

**Relationships:**
- A `VesselVisit` is created and managed by a `ShippingAgentRepresentative`.
- A `VesselVisit` can be modified only while `IN_PROGRESS`.
- A `VesselVisit` can be cancelled when `SUBMITTED`.

---

## 4. Design

### 4.1. Realization

The **VesselVisit Aggregate** is extended to support modification and cancellation of VVNs while preserving domain invariants.

- **Aggregate Root:** `VesselVisit`
- **Value Objects:** `Status`, `Location`, `CargoType`
- **Repository:** `IVesselVisitRepository`
- **Application Service:** `VesselVisitEditingService`

#### 4.1.1. Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.1.2. Sequence Diagram

![SSD - Edit VesselVisit](svg/sequence-diagram1.svg)

---

### 4.3. Applied Patterns

- **Aggregate Root:** Controls VVN invariants and state transitions.
- **Domain Service:** Orchestrates update and cancellation logic.
- **Repository Pattern:** Abstracts persistence for editing and cancellation operations.
- **Specification Pattern:** Ensures editing is only allowed under the correct status conditions.

---

### 4.4. Acceptance Tests

**Test 1:** *Edit any field while IN_PROGRESS*

**Refers to AC1**

```csharp
[Fact]
public void Can_Edit_VVN_When_InProgress()
{
    var vvn = VesselVisit.Create("IMO123", Status.IN_PROGRESS);
    vvn.UpdateDetails(newEta, newEtd, "Updated requirements");
    Assert.Equal("Updated requirements", vvn.SpecialRequirements);
}

````

**Test 2:** *Prevent editing when SUBMITTED*

**Refers to AC3**

```csharp
[Fact]
public void Cannot_Edit_VVN_When_Submitted()
{
    var vvn = VesselVisit.Create("IMO123", Status.SUBMITTED);
    Assert.Throws<InvalidOperationException>(() => vvn.UpdateDetails(newEta, newEtd, "New info"));
}
````

**Test 3:** *Allow cancellation when SUBMITTED*

**Refers to AC3 & AC5**

```csharp
[Fact]
public void Can_Cancel_When_Submitted()
{
    var vvn = VesselVisit.Create("IMO123", Status.SUBMITTED);
    vvn.Cancel();
    Assert.Equal(Status.CANCELLED, vvn.Status);
}

```
## 5. Implementation

The implementation of the **Vessel Visit Notification Editing & Completion** feature follows **Domain-Driven Design (DDD)** principles, ensuring a clear separation of concerns and enforcing all business rules.  
This domain is a core part of the **Vessel Visit Management Bounded Context**, as it allows shipping agent representatives to modify, complete, or cancel a notification before final submission.

For the **Vessel Visit Notification (VVN) Editing** context, the main components are structured as follows:

- **Entities (`Entities`)**:
    - `VesselVisit` – Aggregate Root representing a vessel visit request, with editable attributes like ETA, ETD, requirements, and crew details.

- **Value Objects (`ValueObjects`)**:
    - `ETA` / `ETD` – Estimated times of arrival and departure, validated for chronological consistency.
    - `SpecialRequirements` – Holds additional operational data provided by the shipping agent.

- **Repositories (`Repositories`)**:
    - `IVesselVisitRepository` – Abstraction for persistence operations (`AddAsync`, `UpdateAsync`, `FindByIdAsync`, etc.).

- **Services (`Services`)**:
    - `VesselVisitEditingService` – Coordinates the editing and cancellation use cases.
    - `VesselVisitQueryService` – Provides search and filtering capabilities for vessel visits.

### 5.1 Implementation Evidence

- **Aggregate Root – `VesselVisit`**  
  The `VesselVisit` entity is the central component, maintaining all state transitions and enforcing business invariants.  
  It provides methods such as:
    - `UpdateDetails()` – Allows modification of any field while the status is `IN_PROGRESS`.
    - `Submit()` – Changes status to `SUBMITTED`, freezing further edits.
    - `Cancel()` – Cancels a submitted request before review.

  **Rules enforced:**
    - Edits are only allowed when the status is `IN_PROGRESS`.
    - Cancellation is allowed when the status is `SUBMITTED`.
    - ID and immutable identifiers cannot be changed under any circumstances.

- **Application Service – `VesselVisitEditingService`**  
  Handles orchestration of the editing lifecycle:
    - `EditAsync()` – Validates state, applies changes, and persists them.
    - `CancelAsync()` – Performs cancellation with auditing information.
    - `SubmitAsync()` – Transitions to the next workflow stage.

- **Repository – `IVesselVisitRepository`**  
  Provides persistence and querying logic for vessel visit notifications.

- **Testing**
    - **Unit Tests:** Validate state transition logic (e.g., preventing edits in `SUBMITTED`).
    - **Integration Tests:** Ensure repository interactions and query results.
    - **Behavioral Tests:** Simulate end-to-end editing and cancellation scenarios.

---

## 6. Integration/Demonstration

The **Vessel Visit Update & Cancellation** feature was designed to integrate seamlessly with the rest of the system through well-defined interfaces and service layers, enabling easy testing, extension, and maintenance.

### 6.1 Integration with Other Layers

- The **Domain Layer** is **decoupled** from infrastructure and presentation concerns. All update and cancellation operations are handled through repository interfaces (`IVesselVisitRepository`), which are implemented in the Infrastructure Layer using **Entity Framework Core**.
- The **Application Layer** orchestrates domain logic by calling services such as `VesselVisitAppService`, ensuring that business rules (e.g., allowed fields for modification, state transitions) remain encapsulated within the domain.
- The **Web Layer (ASP.NET Controllers)** interacts with the application services to expose endpoints for editing and cancelling vessel visits, ensuring a clear separation between HTTP handling and business logic.

```csharp
[Controller] --> [Application Service] --> [Domain Entity / Service] --> [Repository] --> [Database]
```

This separation enables:
- Easier testing and mocking of domain behavior. 
- Future replacement of infrastructure components without impacting core logic. 
- Reuse of the domain layer in other contexts (e.g., CLI tools, APIs, background services).

### 6.2 Demonstration

To demonstrate the functionality of the Vessel Visit Update & Cancellation feature:
- The domain diagram (vessel-visit-update-domain-model.puml) can be rendered using PlantUML to visualize entities, value objects, and relationships. 
- Sequence diagrams illustrate key workflows, such as updating a vessel visit, resubmitting a previously rejected visit, and cancelling a visit. 
- Functional demonstrations are provided via API endpoints such as:
  - PUT /api/vesselVisits/{id} – Update the details of a vessel visit while it is in progress or after rejection. 
  - DELETE /api/vesselVisits/{id} – Cancel a vessel visit (status changes to CANCELLED). 
  - POST /api/vesselVisits/{id}/submit – Resubmit a vessel visit for approval after modifications.

These use cases validate that the implemented domain model supports the system’s business requirements and operational workflows.

## 7. Observations

- The update and cancellation workflow provides essential flexibility for shipping agent representatives, enabling them to correct errors, update cargo or crew information, or cancel requests when operational changes occur. 
- Ensuring that only mutable fields (excluding the ID) can be modified after submission maintains data integrity while supporting necessary changes. 
- The introduction of a CANCELLED status ensures that all lifecycle transitions of a vessel visit are traceable and auditable. 
- Integration with the approval workflow (US 2.2.7) ensures rejected visits can be resubmitted once corrected, improving communication and operational coordination with the Port Authority. 
- Applying Clean Architecture and DDD principles improves testability, scalability, and future-proofing, allowing this domain model to evolve alongside other bounded contexts such as Berth Planning, Security Checks, and Resource Allocation.