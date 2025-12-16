# US2.2.2 - Register and Update Vessel Records

## 1. Requirements Engineering

### 1.1 User Story Description

As a Port Authority Officer, I want to register and update vessel records, so that valid vessels can be referenced in visit notifications.

### 1.2 Customer Specifications and Clarifications

The system must allow:

* **Registering a Vessel**
    * Input IMO, name, type, dimensions, TEU capacity, and priority.
    * Verify if vessel with the same IMO already exists.
    * Persist valid vessels to the database.
    * Return 201 Created with vessel details if successful.
    * Return 409 Conflict if the vessel already exists.

* **Updating a Vessel**
    * Input IMO and updated vessel information (name, type, dimensions, capacity, priority).
    * Validate vessel existence.
    * Update vessel while maintaining domain invariants.
    * Persist changes to the repository.
    * Return 200 OK with updated vessel details if successful.
    * Return 404 Not Found if the vessel does not exist.

**Clarifications:**

* **Q: Can a vessel be registered without an IMO?**
    * A: No, IMO is mandatory and unique.

* **Q: Can the system update only part of the vessel data?**
    * A: Yes, the update command may include partial updates, but domain invariants must always be preserved.

* **Q: Are there restrictions on vessel types or priorities?**
    * A: Vessel type and priority must match the allowed values defined in the domain model (VesselType, PriorityType).

### 1.3 Acceptance Criteria

* **AC1**: Vessels can be registered with all required fields and stored in the repository.
* **AC2**: Duplicate IMO registration is prevented (409 Conflict).
* **AC3**: Vessels can be updated with valid data while preserving domain invariants.
* **AC4**: Attempting to update a non-existent vessel returns 404 Not Found.
* **AC5**: API responses include relevant DTOs with updated vessel information.

### 1.4 Updated Dependencies

* **US210 – Vessel Type Management**
    * The vessel type definitions (name, description, capacity, operational constraints) must be available to reference when registering or updating vessel records.
    * Ensures consistency between vessel type and operational constraints for valid vessel classification.

* **US220 – Vessel Repository Access**
    * Access to existing vessel records for validation of IMO uniqueness, search, and retrieval.
    * Necessary to prevent duplicate entries and validate updates.

* **US225 – Persistence Layer / Domain Entity Operations**
    * Repository layer operations to persist new vessels and update existing ones while maintaining domain invariants.

* **US2.2.1 – Vessel Type Creation and Update** *(added dependency)*
    * Vessel types must exist and be maintained before they can be referenced in vessel records.
    * Supports validation and classification consistency.

* **US2.2.5 – Shipping Agent Organizations** *(optional dependency for operator/owner validation)*
    * Vessels reference operators/owners that must exist in the system, ensuring that vessel records are tied to valid shipping organizations.

* **US2.2.3 / US2.2.4 – Dock and Storage Area Context (contextual dependency)**
    * While not mandatory for registering vessels, updated vessel dimensions, TEU capacity, and type may affect assignment to docks or storage areas in other modules.

* **US2.2.7 – Vessel Visit Notifications (indirect dependency)**
    * Registered vessels are referenced in visit notifications, so consistent vessel registration ensures notifications can be processed correctly.

### 1.5 Input and Output Data

**Input Data:**

* Typed data:
    * IMO, vessel name, type, dimensions (length, width, height), TEU capacity, priority.
* Selected data:
    * Optional metadata for vessel categorization (e.g., regulatory flags).

**Output Data:**

* VesselDto with all vessel attributes and unique identifier (IMO).
* API status codes: 201 Created, 200 OK, 404 Not Found, 409 Conflict.

### 1.6 System Sequence Diagram (SSD)

![Sequence Diagram](docs/sprint1/ARQSI/US_2_2_7/Requirements/svg/sequence-diagram.png)
