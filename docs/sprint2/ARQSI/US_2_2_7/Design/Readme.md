# US2.2.7 – Review pending Vessel Visit Notifications

## 3. Design

### 3.1. Design Overview

The design for the "Review and Approve/Reject Vessel Visit Notifications" functionality follows the layered and modular architecture principles defined for the project. The process is initiated by the **Port Authority Officer** via the user interface, which delegates requests to the **VesselVisitsController** in the Web API layer.

The controller interacts with the **VesselVisitAppService**, which encapsulates the business logic for managing vessel visit notifications. This service interacts with the **IVesselVisitRepository** to persist or retrieve vessel visit data, the **VesselVisit** domain entity to enforce business rules, and the **DecisionLog** entity to record decisions for auditing purposes.

Key behaviors and responsibilities include:

- Only authorized Port Authority Officers can review, approve, or reject vessel visit notifications.
- **Reviewing notifications** retrieves all pending vessel visits from the repository.
- **Approval**:
    - Validates that the vessel visit exists.
    - Calls `Approve()` on the `VesselVisit` entity.
    - Assigns a temporary dock (`AssignDock`).
    - Logs the decision using the `DecisionLog`.
    - Persists updated vessel visit data via the repository.
- **Rejection**:
    - Validates that the vessel visit exists.
    - Calls `Reject(reason)` on the `VesselVisit` entity with a justification.
    - Logs the decision using the `DecisionLog`.
    - Persists updated vessel visit data via the repository.
- The repository layer abstracts data persistence, providing a clear separation between domain logic and storage.
- The domain entity (`VesselVisit`) enforces business invariants such as valid IMO, dock assignment for approvals, and proper handling of rejection justifications.
- The controller returns appropriate HTTP responses: `200 OK` for successful approvals/rejections, `404 Not Found` if the vessel visit does not exist.

This design ensures reliability, maintainability, and adherence to functional and non-functional requirements while remaining aligned with project architecture.

### 3.2. Sequence Diagram(s)

![Sequence Diagram](svg/sequence-diagram.png)

The sequence diagram illustrates the flow for **reviewing, approving, and rejecting vessel visit notifications**:

- **Review Pending Notifications**:
    - The Port Authority Officer requests pending vessel visits via the Web API.
    - The **VesselVisitsController** calls `GetPendingAsync()` on the AppService.
    - The AppService queries the repository (`GetPendingAsync`) and returns a list of `VesselVisitDto`.
    - The controller responds with HTTP `200 OK` and the list of pending notifications.

- **Approve a Vessel Visit**:
    - The officer sends a `DecisionCommand` with approval via the Web API.
    - The AppService retrieves the `VesselVisit` by ID (`GetByIdAsync`).
    - If found:
        - Calls `Approve()` on `VesselVisit`.
        - Assigns a dock via `AssignDock(cmd.dockId)`.
        - Logs the decision in `DecisionLog` with officer ID and timestamp.
        - Updates the repository (`UpdateAsync`).
        - Returns a `VesselVisitDto` with HTTP `200 OK`.
    - If not found:
        - Returns HTTP `404 Not Found`.

- **Reject a Vessel Visit**:
    - The officer sends a `DecisionCommand` with rejection and justification.
    - The AppService retrieves the `VesselVisit` by ID.
    - If found:
        - Calls `Reject(cmd.justification)` on `VesselVisit`.
        - Logs the decision in `DecisionLog`.
        - Updates the repository.
        - Returns a `VesselVisitDto` with HTTP `200 OK`.
    - If not found:
        - Returns HTTP `404 Not Found`.

### 3.3. Design Patterns (if any)

- **Controller Pattern:** The Web API controller handles incoming requests and delegates to the application service.
- **Application Service Layer:** Encapsulates business logic for reviewing, approving, and rejecting notifications, keeping domain rules centralized.
- **Repository Pattern:** Abstracts data persistence for `VesselVisit` entities, allowing the domain to remain persistence-agnostic.
- **Domain Entity / Aggregate Root:** `VesselVisit` enforces business invariants, maintains state, and supports domain operations `Approve()` and `Reject()`.
- **Decision Logging Entity:** `DecisionLog` ensures auditability of approvals and rejections.
- **Separation of Concerns:** Presentation, application logic, domain, and persistence layers are clearly separated.
- **SOLID Principles:** Applied across layers to ensure maintainability, extensibility, and testability.

This design guarantees **consistent business rules enforcement, reliable decision tracking, and auditability** for vessel visit notifications, fully aligned with the requirements of US 2.2.7.
