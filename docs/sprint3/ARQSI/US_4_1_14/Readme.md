# US 4.1.14 - Manage Complementary Task Categories

## 1. Requirements Engineering

### 1.1. User Story Description

As a Port Operations Supervisor, I want to manage the catalog of Complementary Task Categories, so that non cargo related activities are consistently classified and can be properly recorded during vessel visits.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* The system must support CRUD operations for Complementary Task Categories.
* These categories classify non cargo related operational activities that can occur during vessel visits.
* Each category must be uniquely identifiable by a code and include a human readable name and description.
* Categories may optionally define a default duration, representing expected impact, for example a typical delay.

**From the client clarifications:**
* **Question:** Are Complementary Task Categories mandatory for all vessel visits?
* **Answer:** No. Categories are optional and only applied when complementary tasks are registered.
* **Question:** Can a category be removed if it has already been used?
* **Answer:** The system must prevent deletion of categories that are already associated with recorded tasks, or reject the operation with an appropriate error.

### 1.3. Acceptance Criteria

* **AC1:** The REST API must expose CRUD endpoints for Complementary Task Categories.
* **AC2:** Each category must contain a unique code, a name, and a description.
* **AC3:** Categories may optionally define a default duration to represent expected impact.
* **AC4:** The SPA must allow users to list, search by code, create, update, and delete categories.
* **AC5:** The system must reject deletion of categories that are already in use.
* **AC6:** All operations must validate required fields and uniqueness of the category code.

### 1.4. Found out Dependencies

* **Master Data:** Dependency on consistent identifiers for Complementary Task Categories across the system.
* **Vessel Visit Module:** Dependency on the use of categories when registering complementary tasks.
* **Persistence Layer:** Dependency on the storage and retrieval of category definitions.

### 1.5. Input and Output Data

**REST Endpoints:**
* `POST /complementary-tasks-categories`
* `GET /complementary-tasks-categories`
* `GET /complementary-tasks-categories/{code}`
* `PUT /complementary-tasks-categories/{code}`
* `DELETE /complementary-tasks-categories/{code}`

**Input Data (REST Requests):**

* **Create Category (POST body):**
    * `code`: Unique category code (e.g. CTC001).
    * `name`: Category name (e.g. Security Check).
    * `description`: Brief context of the task type.
    * `duration`: Optional default duration, expected delay or time in hours or minutes depending on system conventions.

* **Update Category (PUT body):**
    * `name`: Updated name.
    * `description`: Updated description.
    * `duration`: Optional updated default duration.

* **Delete Category (DELETE):**
    * `code`: Category identifier.

**Output Data (JSON Responses):**

* **Success Responses:**
    * `201 Created`: Returns created category DTO.
    * `200 OK`: Returns list or single category DTO, returns updated category DTO on update.
    * `204 No Content`: Returns empty response on successful delete.

* **Error Responses:**
    * `400 Bad Request`: Missing or invalid data, for example invalid code or invalid duration.
    * `404 Not Found`: Category does not exist for get by code or delete.
    * `500 Internal Server Error`: Unexpected server error.

---

## 2. Design - System Sequence Diagrams (SSD)

### 2.1. Level 1 - System Overview

This diagram shows the interaction between the Port Operations Supervisor and the System for managing Complementary Task Categories.

![Level 1 SSD](c4_model/level_1/process-view.svg)

### 2.2. Level 2 - System Communication

This diagram focuses on the interaction between the SPA Frontend and the Backend API when managing Complementary Task Categories.

![Level 2 SSD](c4_model/level_2/process-view.svg)

### 2.3. Level 3 - Implementation Detail

#### Frontend (Angular)

The interaction between Components, Service, and API.

* **Step 1:** User opens the Complementary Task Categories management UI.
* **Step 2:** The UI loads the current list using `GET /complementary-tasks-categories`.
* **Step 3:** The user may search by code using `GET /complementary-tasks-categories/{code}`.
* **Step 4:** The user may create a new category, providing required fields, and submits using `POST /complementary-tasks-categories`.
* **Step 5:** The user may update a category using `PUT /complementary-tasks-categories/{code}`.
* **Step 6:** The user may delete a category after confirmation, using `DELETE /complementary-tasks-categories/{code}`.
* **Step 7:** The UI provides feedback using SweetAlert2 for success, warning, and error scenarios.

![Level 3 SSD](c4_model/level_3/frontend-process-view.svg)

#### Backend (Node.js)

Detailed flow between Route, Controller, Service, and Repository.

* **Step 1:** The route receives the request and forwards it to the controller.
* **Step 2:** The controller validates parameters and payload, then calls the service.
* **Step 3:** The service applies business rules, including validation of code format and duration rules, and uniqueness for create.
* **Step 4:** The repository performs persistence operations using MongoDB.
* **Step 5:** The controller returns the correct HTTP status code based on the result.

![Level 3 SSD](c4_model/level_3/operations-management-process-view.svg)

### 2.4. Level 4 - Technical Detail (Logic Flow)

#### Frontend (Angular)

Detailed view of form validation, loading states, user confirmation, and SweetAlert2 feedback.

* **Create:** Validate required fields, call service, show success or error.
* **Get by Code:** Validate input, call service, show result or not found.
* **Update:** Validate editable fields, call service, show success or error.
* **Delete:** Confirm action, call service, show success or error.

![Level 4 SSD](c4_model/level_4/frontend-process-view.svg)

#### Backend (Node.js)

The internal process follows these steps:
1. **Validation:** Validate code format and required fields, validate duration when provided.
2. **Uniqueness:** On create, reject if a category with the same code already exists.
3. **Processing:** Create, list, retrieve by code, update, or delete the category.
4. **Persistence:** Save or remove records in MongoDB using the repository.
5. **Response:** Return success or error with correct status code.

![Level 4 SSD](c4_model/level_4/operations-management-process-view.svg)

---

## 3. Implementation Remarks

* **Consistency:** Centralized category definitions ensure uniform classification of complementary tasks.
* **Validation:** Category code format and duration validation reduce ambiguity and avoid invalid catalog entries.
* **Usability:** The SPA supports efficient operations through dedicated components for create, search, update, and delete, with clear feedback dialogs.

---

## 4. Testing Strategy

* **Unit Tests (Service):**
    * Verify creation of valid categories.
    * Ensure duplicate category codes are rejected.
    * Verify update of existing categories.
    * Verify duration validation, rejecting invalid or non numeric durations.
    * Ensure deletion fails when category is in use, when applicable in the domain.

* **Integration Tests:**
    * Validate POST, GET all, GET by code, PUT, DELETE endpoints.
    * Ensure correct HTTP status codes for validation errors and not found scenarios.
    * Validate persistence changes in MongoDB for create, update, and delete.
