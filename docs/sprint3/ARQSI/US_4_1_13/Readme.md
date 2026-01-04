# US 4.1.13 - Record and Manage Operational Incidents

## 1. Requirements Engineering

### 1.1. User Story Description

As a Logistics Operator, I want to record and manage incidents that affect the execution of port operations, so that delays and operational disruptions can be accurately tracked, scoped, and analyzed.

This functionality ensures that operational disruptions are consistently documented, can be linked to the execution layer, and can be monitored in real time by highlighting active incidents that are impacting ongoing work.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* The system must support CRUD operations for incidents through the REST API.
* Incidents must be searchable and filterable by operational context, including vessel, date range, severity, and status.
* Incidents must support different scopes of impact:
    * Affect all ongoing VVEs.
    * Affect specific VVEs selected manually.
    * Affect upcoming VVEs planned for a later period.
* Incidents must support lifecycle management, allowing them to be active while ongoing, and resolved when an end time is registered.
* When an incident is resolved, the system must compute its duration automatically.

**From the client clarifications:**
* **Question:** Can an incident be created without an end time?
* **Answer:** Yes. An incident without an end time is considered active, and must be highlighted in the SPA to indicate it is currently impacting operations.
* **Question:** How should the system handle linking VVEs to an incident?
* **Answer:** The system must allow quick association or detachment of VVEs, supporting operational adjustments, while preserving consistency with the incident scope rules.

### 1.3. Acceptance Criteria

* **AC1:** The REST API must expose CRUD endpoints for incidents.
* **AC2:** The SPA must allow filtering and listing incidents by vessel, date range, severity, or status (active or resolved).
* **AC3:** The SPA must allow quickly associating or detaching affected VVEs.
* **AC4:** The SPA must highlight active incidents that are currently impacting operations.
* **AC5:** Each incident record must include:
    * A unique generated ID.
    * A reference to an Incident Type.
    * Start timestamp and optional end timestamp.
    * Severity level (minor, major, critical).
    * Free text description.
    * Responsible user (creator).
* **AC6:** An incident may affect:
    * All ongoing VVEs.
    * Specific VVEs.
    * Upcoming VVEs planned for later execution in the same day or period.
* **AC7:** When an incident is marked as resolved (end time set), its duration must be computed automatically.

### 1.4. Found out Dependencies

* **Vessel Visit Execution Module:** Dependency on the existence of VVEs for linking, scoping, and impact analysis.
* **Incident Types:** Dependency on a catalog of Incident Types exposed by the backend, used as a required reference during incident creation and updates.
* **Authentication and Audit:** Dependency on authenticated user information to set and persist the responsible user (creator) on incident creation.
* **Persistence Layer:** Dependency on storing incident entities and their affected VVE links in MongoDB.

### 1.5. Input and Output Data

**REST Endpoints:**
* `GET /incident-types`
* `POST /incidents`
* `GET /incidents`
* `GET /incidents/{id}`
* `PUT /incidents/{id}`
* `PATCH /incidents/{id}/resolve`
* `PATCH /incidents/{id}/attach-vve`
* `PATCH /incidents/{id}/detach-vve`
* `DELETE /incidents/{id}`

**Input Data:**

* **Create Incident (POST body):**
    * `id`: Incident identifier (generated or server produced, depending on implementation).
    * `incidentTypeId`: Reference to incident type.
    * `startTime`: Incident start timestamp.
    * `endTime`: Optional end timestamp.
    * `severity`: Severity level.
    * `description`: Free text description.
    * `createdBy`: Responsible user.
    * `status`: Active or resolved.
    * `scope`: Impact scope, for example ALL_ONGOING, SPECIFIC, UPCOMING.
    * `affectedVveIds`: Optional list of VVE ids when scope is SPECIFIC.
    * `upcomingFrom`, `upcomingTo`: Optional window definition when scope is UPCOMING.

* **List and Filter (GET query params):**
    * `vesselName` or `vesselId`: Optional vessel filter.
    * `incidentTypeId`: Optional incident type filter.
    * `severity`: Optional severity filter.
    * `status`: Optional status filter (active or resolved).
    * `scope`: Optional scope filter.
    * `createdBy`: Optional creator filter.
    * `dateFrom`, `dateTo`: Optional date range filter.

* **Update Incident (PUT body):**
    * Update any mutable fields, including type, severity, description, scope, affected VVEs, and timestamps when allowed.

* **Resolve Incident (PATCH body):**
    * `endTime`: End timestamp, required for resolution.

* **Attach or Detach VVE (PATCH body):**
    * `vveId`: VVE id to attach or detach.

* **Delete Incident (DELETE):**
    * `id`: Incident identifier.

**Output Data:**

* **Success Responses:**
    * Incident DTO including:
        * `id`
        * `incidentTypeId`
        * `startTime`, `endTime`
        * `durationMinutes` when resolved
        * `severity`
        * `status`
        * `scope`
        * `description`
        * `createdBy`
        * `affectedVveIds`
    * List DTO for filtered queries.

* **Error Responses:**
    * `400 Bad Request`: Missing required data or invalid enum values.
    * `404 Not Found`: Incident not found.
    * `409 Conflict`: Conflicts when attaching or detaching VVEs based on status or scope rules.
    * `500 Internal Server Error`: Unexpected server error.

---

## 2. Design - System Sequence Diagrams (SSD)

### 2.1. Level 1 - System Overview

This diagram shows the interaction between the Logistics Operator and the System as a black box.

![Level 1 SSD](c4_model/level_1/process-view.svg)

### 2.2. Level 2 - System Communication

This diagram focuses on the interaction between the SPA Frontend, the Incidents API, and MongoDB, including incident types loading.

![Level 2 SSD](c4_model/level_2/process-view.svg)

### 2.3. Level 3 - Implementation Detail

#### Frontend (Angular)

The interaction between components, service, and API:
* The list and filtering flow is handled by `IncidentsSearchComponent`.
* The creation flow is handled by `IncidentCreateComponent`.
* Updates are handled by `IncidentUpdateComponent`.
* Resolution is handled by `IncidentResolveComponent`.
* VVE association management is handled by `IncidentVveLinksComponent`.
* All flows use the shared incidents service and SweetAlert2 for feedback.

![Level 3 SSD](c4_model/level_3/frontend-process-view.svg)

#### Backend (Node.js)

Detailed flow between route, controller, service, repository, and mapping layers:
* The route delegates to controller methods for each endpoint.
* The service applies validation rules, scope rules, and computes duration on resolve.
* The repository handles MongoDB persistence via the incidents schema.
* Mapping converts between persistence, domain, and DTO structures.

![Level 3 SSD](c4_model/level_3/operations-management-process-view.svg)

### 2.4. Level 4 - Technical Detail (Logic Flow)

#### Frontend (Angular)

Detailed view including:
* Form validation and normalization, including CSV parsing for VVE ids.
* Loading states for list, create, update, resolve, and link operations.
* SweetAlert2 feedback on success and error.
* Highlighting active incidents in the results table.

![Level 4 SSD](c4_model/level_4/frontend-process-view.svg)

#### Backend (Node.js)

The internal process follows these steps:
1. **Validation:** Validate required fields, enums, and timestamps.
2. **Filtering:** Translate query params into repository filters, optionally matching vessel through VVE lookup.
3. **Scope Handling:** Apply scope rules for affectedVveIds and upcoming windows.
4. **Duration Computation:** On resolve, compute duration automatically from `startTime` and `endTime`.
5. **Persistence:** Save changes via repository and schema.
6. **Response:** Return proper HTTP status codes and DTO results.

![Level 4 SSD](c4_model/level_4/operations-management-process-view.svg)

---

## 3. Implementation Remarks

* **Domain Consistency:** The incidents aggregate encapsulates the core incident state, ensuring that active and resolved states are represented consistently through timestamps and status.
* **Automatic Duration:** Resolution always computes duration automatically, avoiding manual calculations and ensuring consistent reporting for later analysis.
* **Scope Based Impact:** Incident scope supports different operational usage patterns, enabling incidents that affect all current operations, specific executions, or upcoming executions in a period.
* **Usability and Feedback:** The SPA uses dedicated components for each operation and provides clear feedback through SweetAlert2, while highlighting active incidents to support fast situational awareness.
* **Separation of Concerns:** Filtering and list logic is separated from mutation flows, and attach or detach operations provide quick linkage management without requiring full incident updates.

---

## 4. Testing Strategy

* **Unit Tests (Service Layer):**
    * Verify incident creation validates required fields and enums.
    * Verify list filtering by status, severity, scope, date ranges, and incident type.
    * Verify resolve computes duration correctly and enforces end time validity.
    * Verify attach and detach VVE enforce scope and status constraints.
    * Verify update recomputes duration when end time is set, when applicable.

* **Integration Tests:**
    * Validate GET /incident-types returns type catalog for frontend dropdown.
    * Validate POST /incidents persists incidents and returns 201 Created.
    * Validate GET /incidents supports filters and returns the expected result set.
    * Validate PATCH /incidents/{id}/resolve persists endTime and durationMinutes.
    * Validate attach and detach endpoints update affectedVveIds correctly and return proper errors on conflicts.
    * Validate DELETE /incidents/{id} returns 204 No Content when successful and 404 when not found.
