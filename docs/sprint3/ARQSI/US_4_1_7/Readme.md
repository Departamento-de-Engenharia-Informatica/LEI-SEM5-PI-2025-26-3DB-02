# US 4.1.7 - Create a Vessel Visit Execution When a Vessel Arrives

## 1. Requirements Engineering

### 1.1. User Story Description

As a Logistics Operator, I want to create a Vessel Visit Execution (VVE) record when a vessel arrives at the port, so that the actual start of operations can be logged and monitored.

This functionality registers the real arrival moment and starts the execution lifecycle for a vessel visit, enabling monitoring and later operational updates such as berthing and completion.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* The system must allow creating a VVE referencing an existing Vessel Visit Notification (VVN).
* The recorded fields must include:
    * Vessel identifier
    * Actual arrival time at the port
    * Creator user ID
* A VVE identifier must be automatically assigned, using a pattern similar to VVN IDs.
* The created VVE must start with status **IN_PROGRESS**.
* The SPA must simplify VVE creation using available VVN information.

**From the implementation clarifications based on the provided code:**
* **Question:** Can a VVE be created for a VVN with no planned operations?
* **Answer:** No. The backend rejects creation if no operation plan items exist for the provided VVN ID (`No operation plans found for the provided VVN ID.`).
* **Question:** How is the VVE identifier generated?
* **Answer:** The backend generates it sequentially based on existing executions for the same VVN, using the format `{vvnId}-EXE-0N`, for example `Visit-ULCV-003-EXE-01`.
* **Question:** How does the SPA help the operator fill the form?
* **Answer:** The SPA loads persisted Operation Plans, then allows selecting an Operation Plan ID and a VVN ID, and auto fills fields such as vesselId and dockId using the selected plan item.

### 1.3. Acceptance Criteria

* **AC1:** The REST API must allow creating a new VVE referencing an existing VVN.
* **AC2:** The created VVE must include vessel identifier, actual arrival time, and creator user ID.
* **AC3:** The system must automatically assign a new VVE identifier using a VVN like pattern.
* **AC4:** The SPA must ease VVE creation using available VVN information.
* **AC5:** Once created, the VVE must be marked as **IN_PROGRESS**.
* **AC6:** The backend must reject creation when there are no planned operations for the given VVN.
* **AC7:** The backend must reject creation when the number of existing executions reaches the number of planned items for that VVN.

### 1.4. Found out Dependencies

* **Operation Plans:** VVE creation depends on persisted Operation Plan items for the chosen VVN, because the backend selects the next planned item sequentially.
* **Authentication:** The backend uses the authorization header as the creator identifier for auditing.
* **Persistence Layer:** VVE records must be stored and retrieved via MongoDB, through the repository layer.
* **Frontend Dependencies:** The VVE creation UI depends on listing Operation Plans to obtain VVN options and auto fill vesselId and dockId.

### 1.5. Input and Output Data

**Input Data (SPA and REST):**
* `operationPlanId` selected in the SPA to narrow available VVNs for creation.
* `vvnId` selected from plan items.
* `actualArrivalTime` provided by the operator.
* Other values may exist in the SPA form, but the backend builds the final execution record from the selected plan item:
    * `vesselId`
    * `actualDockId`
    * `actualCraneId`
    * `actualStorageId`
    * `actualStaffIds`

**REST Request (Create VVE):**
* `POST /vves/create`
    * Body:
        * `vvnId` string
        * `actualArrivalTime` ISO date time
        * Optional fields may be sent by the SPA, but the backend derives core fields from the plan item.

**Output Data (Create VVE Response):**
* `201 Created` with a VVE DTO including at least:
    * `id` generated execution id, for example `Visit-ULCV-003-EXE-01`
    * `vvnId`
    * `vesselId`
    * `operationPlanId` set to the selected plan item id
    * `parentOperationPlanId`
    * `actualArrivalTime`
    * `actualDockId`
    * `actualCraneId`
    * `actualStorageId`
    * `actualStaffIds`
    * `status` set to `IN_PROGRESS`
    * `audit` information identifying the creator

**Error Responses:**
* `400 Bad Request` if `vvnId` or `actualArrivalTime` are missing.
* `400 Bad Request` if no plan items exist for the given VVN.
* `400 Bad Request` if execution capacity is exhausted for that VVN.
* `401 Unauthorized` if the request is not authenticated.

---

## 2. Design - System Sequence Diagrams (SSD)

### 2.1. Level 1 - System Overview

This diagram shows the interaction between the Logistics Operator and the System as a black box for creating a VVE.

![Level 1 SSD](c4_model/level_1/process-view.svg)

### 2.2. Level 2 - System Communication

This diagram focuses on the interaction between the SPA Frontend, the OEM Backend, and MongoDB during VVE creation.

![Level 2 SSD](c4_model/level_2/process-view.svg)

### 2.3. Level 3 - Implementation Detail

#### Frontend (Angular)

The interaction between `VveCreateComponent`, `OperationsPlansService`, `VesselVisitExecutionService`, and the API:
* The component loads Operation Plans to populate the plan dropdown.
* When a plan is selected, the component fills the VVN dropdown from the plan items.
* When a VVN is selected, the component auto fills vesselId and dockId.
* The component submits the create request and shows success or error feedback using SweetAlert2.

![Level 3 SSD](c4_model/level_3/frontend-process-view.svg)

#### OEM Backend (Node.js)

Detailed flow between Route, Controller, Service, repositories, and domain creation:
* Controller validates required fields.
* Service loads plan items for the given VVN, validates capacity, and selects the next plan item.
* Service generates the sequential execution id and creates a new `VesselVisitExecution` aggregate with status IN_PROGRESS.
* Service persists the aggregate and returns a DTO.

![Level 3 SSD](c4_model/level_3/operations-management-process-view.svg)

### 2.4. Level 4 - Technical Detail (Logic Flow)

#### Frontend (Angular)

Detailed view including:
* loading state handling for plan retrieval and create submission
* auto fill behavior based on selected VVN
* SweetAlert2 feedback and form reset on success

![Level 4 SSD](c4_model/level_4/frontend-process-view.svg)

#### OEM Backend (Node.js)

The internal process within `VVEService.createVVE` follows these steps:
1. Validate the request payload has `vvnId` and `actualArrivalTime`.
2. Query Operation Plan items by `vvnId`.
3. Query existing executions by `vvnId` to compute the next sequential index.
4. Validate capacity, ensuring executions do not exceed planned items.
5. Select the next plan item and load the parent Operation Plan aggregate.
6. Generate execution id as `{vvnId}-EXE-0N`.
7. Create the `VesselVisitExecution` aggregate with audit info and status IN_PROGRESS.
8. Persist through repository and return DTO using `VVEMap`.

![Level 4 SSD](c4_model/level_4/operations-management-process-view.svg)

---

## 3. Implementation Remarks

* **Deterministic Sequencing:** The service selects the next plan item using the count of existing executions, ensuring repeatable mapping between planned operations and execution records.
* **Data Integrity:** Creation is rejected when no operation plan items exist, and also when execution capacity is exhausted for the VVN.
* **Auditability:** The creator identifier is attached through audit info during creation.
* **UX Support:** The SPA reduces manual input by auto filling vesselId and dockId from the selected plan item.

---

## 4. Testing Strategy

* **Unit Tests (Service Layer):**
    * Create VVE succeeds when plan items exist and capacity is available.
    * Create VVE fails when `vvnId` is missing.
    * Create VVE fails when `actualArrivalTime` is missing.
    * Create VVE fails when there are no plan items for the `vvnId`.
    * Create VVE fails when executions count is equal to or greater than planned items count.
    * Generated execution id follows `{vvnId}-EXE-0N` sequencing.

* **Integration Tests:**
    * POST /vves/create returns 201 and a VVE DTO with status IN_PROGRESS.
    * POST /vves/create returns 400 when no operation plans exist for the VVN.
    * POST /vves/create returns 401 when unauthenticated.

* **UI Flow Tests:**
    * Plan dropdown loads from listAllOperationPlans.
    * Selecting a plan populates VVN dropdown.
    * Selecting a VVN auto fills vesselId and dockId.
    * Successful create shows SweetAlert2 success message and resets the form.
