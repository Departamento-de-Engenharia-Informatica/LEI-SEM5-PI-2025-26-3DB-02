# US2.2.2 – Register and Update Vessel Records

## 3. Design

### 3.1. Design Overview

The design for the "Register and Update Vessel Records" functionality follows the layered and modular architectural principles defined for the project. The process is initiated by the **Port Authority Officer** via the user interface, which delegates requests to the **VesselsController** in the Web API layer.

The controller interacts with the **VesselAppService**, which encapsulates the business logic for vessel management. This service interacts with the **IVesselRepository** to persist or retrieve vessel data from the underlying storage. The **Vessel** domain entity ensures that all business invariants are maintained, such as uniqueness of IMO, valid vessel type, TEU capacity, and dimensions.

Key behaviors and responsibilities include:
- Only authorized Port Authority Officers can register or update vessels.
- Registration validates that the IMO is unique before adding a new vessel.
- Updates verify the existence of the vessel and ensure invariants are preserved.
- The repository layer abstracts data persistence, providing a clear separation between domain logic and storage.
- The domain entity (`Vessel`) manages state changes and enforces rules for updates.
- The controller returns appropriate HTTP responses: `201 Created` for successful registration, `200 OK` for successful updates, `404 Not Found` if the vessel does not exist, and `409 Conflict` if attempting to register a duplicate vessel.

This design ensures reliability, maintainability, and adherence to functional and non-functional requirements while remaining aligned with project architecture.

### 3.2. Sequence Diagram(s)

![Sequence Diagram](svg/sequence-diagram.png)

The sequence diagram illustrates the flow for **updating a vessel**:
- The Port Authority Officer sends an `UpdateVesselCommand` via the Web API.
- The **VesselsController** receives the request and calls the **VesselAppService**.
- The AppService queries the repository (`GetByIMOAsync`) to fetch the vessel by IMO.
- If the vessel exists:
    - The AppService calls the `Update` method on the domain entity to apply changes.
    - The vessel ensures invariants are maintained (type, capacity, dimensions, priority).
    - The updated vessel is persisted through the repository (`UpdateAsync`).
    - The controller returns a `VesselDto` with HTTP `200 OK`.
- If the vessel does not exist:
    - The controller returns an HTTP `404 Not Found`.

For **registering a vessel**, the flow is similar:
- The AppService first checks for IMO uniqueness (`ExistsByIMOAsync`).
- If IMO is unique, a new `Vessel` entity is created and persisted.
- Otherwise, a `409 Conflict` response is returned.

### 3.3. Design Patterns (if any)

- **Controller Pattern:** The Web API controller coordinates incoming requests and delegates to the application service.
- **Application Service Layer:** Encapsulates business logic for registering and updating vessels, keeping domain rules centralized.
- **Repository Pattern:** Abstracts data storage, allowing the domain to remain persistence-agnostic.
- **Domain Entity / Aggregate Root:** The `Vessel` entity enforces invariants, maintaining consistency of vessel data.
- **Separation of Concerns:** Presentation, application logic, domain, and persistence layers are clearly separated.
- **SOLID Principles:** Applied across the layers to ensure maintainability, extensibility, and testability.

This design guarantees **data integrity, consistent business rules enforcement, and reliable interactions** for vessel management operations, aligning fully with the requirements of US 2.2.2.
