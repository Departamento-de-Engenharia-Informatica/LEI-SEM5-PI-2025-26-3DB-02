# US 4.1.12 - Manage the Catalog of Incident Types

## 1. Requirements Engineering

### 1.1. User Story Description

As a Port Authority Officer, I want to manage the catalog of Incident Types so that the classification of operational disruptions remains standardized, hierarchical, and clearly distinct from complementary tasks.

This functionality provides a structured taxonomy for incidents, allowing hierarchical grouping, consistent classification, and better filtering in operational monitoring.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* The system must support hierarchical structuring of incident types, allowing each type to optionally reference a parent type.
* CRUD operations must be available via the REST API.
* The SPA must allow listing, filtering, and managing the hierarchy.
* Each Incident Type must include:
    * Unique code, for example `T-INC001`
    * Name, for example Equipment Failure
    * Detailed description
    * Severity classification, for example Minor, Major, Critical
* Incident Types must remain clearly distinct from complementary task categories.

**From implementation clarifications based on the provided codebase structure:**
* Hierarchy is represented through an optional `parentTypeCode` or `parentTypeId` field on the Incident Type entity and DTO.
* Filtering in the SPA supports searching by code, name, severity, and parent grouping, enabling hierarchical navigation.
* Updates must preserve uniqueness of the incident type code, and prevent invalid parent references.

### 1.3. Acceptance Criteria

* **AC1:** CRUD operations for Incident Types must be available via the REST API.
* **AC2:** Incident Types must support hierarchical structuring, allowing a type to reference a parent type.
* **AC3:** The SPA must allow listing, filtering, and managing this hierarchy efficiently.
* **AC4:** Each Incident Type must include a unique code, name, detailed description, and severity classification.
* **AC5:** The system must validate required fields and enforce uniqueness of incident type codes.
* **AC6:** Parent references must be validated, a parent must exist if specified.
* **AC7:** The catalog must remain distinct from complementary task categories, avoiding mixed concerns.

### 1.4. Found out Dependencies

* **Incidents Module:** Incidents reference Incident Types, so types must exist before incidents are created.
* **Persistence Layer:** Incident Type definitions are stored and retrieved from MongoDB.
* **Frontend Dependencies:** The SPA requires listing all types to build dropdowns for parent selection and to render hierarchical filters.

### 1.5. Input and Output Data

**REST Endpoints:**
* `POST /incident-types`
* `GET /incident-types`
* `GET /incident-types/{code}`
* `PUT /incident-types/{code}`
* `DELETE /incident-types/{code}`

**Input Data:**

* **Create Incident Type (POST body):**
    * `code`: unique, for example `T-INC001`
    * `name`
    * `description`
    * `severity`: Minor, Major, Critical
    * `parentCode`: optional, for example `T-INC010`

* **Update Incident Type (PUT body):**
    * `name`
    * `description`
    * `severity`
    * `parentCode`: optional

* **Delete Incident Type (DELETE):**
    * `code`

**Output Data:**

* **Success Responses:**
    * Incident Type DTO containing all stored fields, including optional parent reference.

* **Error Responses:**
    * `400 Bad Request`: missing required fields, invalid severity, invalid parent.
    * `404 Not Found`: type not found.
    * `409 Conflict`: duplicate code, or deletion rejected due to usage.
    * `500 Internal Server Error`: unexpected error.

---

## 2. Design - System Sequence Diagrams (SSD)

### 2.1. Level 1 - System Overview

This diagram shows the interaction between the Port Authority Officer and the System to manage Incident Types.

![Level 1 SSD](c4_model/level_1/process-view.svg)

### 2.2. Level 2 - System Communication

This diagram focuses on the interaction between the SPA Frontend and the Incident Types API backed by MongoDB.

![Level 2 SSD](c4_model/level_2/process-view.svg)

### 2.3. Level 3 - Implementation Detail

#### Frontend (Angular)

The interaction between components and the service:
* `IncidentTypesListComponent` loads all types, supports filtering and hierarchical grouping.
* `IncidentTypeCreateComponent` creates a new type with optional parent selection.
* `IncidentTypeUpdateComponent` updates an existing type and may update parent relation.
* All operations show success and error messages using SweetAlert2.

![Level 3 SSD](c4_model/level_3/frontend-process-view.svg)

#### Backend (Node.js)

Detailed flow between route, controller, service, repository, and mapping:
* Route delegates to controller methods per endpoint.
* Service enforces uniqueness and validates parent reference.
* Repository persists and retrieves types via schema.
* Mapping converts persistence to domain and DTO.

![Level 3 SSD](c4_model/level_3/operations-management-process-view.svg)

### 2.4. Level 4 - Technical Detail (Logic Flow)

#### Frontend (Angular)

Detailed view including:
* Initial load and local filtering of types.
* Parent selection dropdown built from existing types.
* Create and update form validation and submission.
* Confirmation before delete.

![Level 4 SSD](c4_model/level_4/frontend-process-view.svg)

#### Backend (Node.js)

The internal process within IncidentTypesService:
1. Validate payload required fields and severity enum.
2. If parentCode is provided, ensure the parent exists.
3. For create, ensure code uniqueness before saving.
4. For update, ensure the target exists and apply changes.
5. For delete, ensure type is not in use by incidents, or reject with conflict.
6. Persist via repository and return DTO.

![Level 4 SSD](c4_model/level_4/operations-management-process-view.svg)

---

## 3. Implementation Remarks

* **Hierarchy Support:** The catalog supports parent child relationships enabling grouping like Environmental Conditions -> Fog.
* **Consistency:** Unique codes and strict validation prevent ambiguous classifications.
* **Separation of Concerns:** Incident Types are distinct from complementary tasks, avoiding mixed catalogs and ensuring domain clarity.
* **Operational UX:** The SPA supports quick filtering and a hierarchy aware view, improving incident creation workflows downstream.

---

## 4. Testing Strategy

* **Unit Tests (Service Layer):**
    * Create type succeeds with valid data and unique code.
    * Create type fails with missing fields or invalid severity.
    * Create type fails when parentCode does not exist.
    * Update type modifies fields and parent relation correctly.
    * Delete type fails if it is referenced by incidents.

* **Integration Tests:**
    * Validate all CRUD endpoints return correct status codes and JSON.
    * Validate hierarchy filtering on GET endpoints or via SPA local filtering.
    * Validate uniqueness conflicts return 409.
