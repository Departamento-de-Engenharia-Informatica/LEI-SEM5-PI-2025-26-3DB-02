# US 4.1.5 – Identify Vessel Visit Notifications Without Operation Plans

## 1. Requirements Engineering

### 1.1. User Story Description

As a Logistics Operator, I want to identify Vessel Visit Notifications (VVNs) that do not yet have an associated Operation Plan, so that missing plans can be detected and generated before operational execution begins.

This functionality ensures that no vessel visit proceeds without a defined operational plan, avoiding execution gaps, scheduling conflicts, and resource allocation issues.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* The system must be able to identify all Vessel Visit Notifications (VVNs) scheduled for a given day. 
* For each VVN, the system must determine whether an Operation Plan already exists. 
* VVNs without a corresponding Operation Plan must be clearly identified. 
* The operator must be able to trigger the generation of missing plans directly from this view.

**From the client clarifications:**
* A VVN is considered missing a plan if no OperationPlan exists for that VVN on the same target date. 
* The comparison must be done using the VVN identifier, not vessel name or other attributes. 
* The operation must be idempotent and safe to re-run. 
* The result must include only VVNs that are not associated with any existing Operation Plan.

### 1.3. Acceptance Criteria

* **AC1:** The system must retrieve all VVNs for a given day from the Port Management service. 
* **AC2:** The system must retrieve all Operation Plans already created for that same day. 
* **AC3:** The system must identify which VVNs do not appear in any existing Operation Plan. 
* **AC4:** Only missing VVNs must be returned to the user. 
* **AC5:** The operator must be able to trigger the generation of plans for all missing VVNs. 
* **AC6:** If no VVNs are missing, the system must return an empty result set. 
* **AC7:** The operation must not modify existing plans. 
* **AC8:** The logic must support multiple scheduling algorithms (daily, heuristic, genetic).

### 1.4. Found out Dependencies

* **US 4.1.1 / 4.1.2:** Dependency on the availability of Vessel Visit Notifications (VVNs) retrieved from the Port Management system. 
* **US 4.1.3:** Dependency on the Operation Planning subsystem to determine whether an Operation Plan already exists for a given VVN. 
* **US 4.1.4:** Dependency on the planning algorithms (daily, heuristic, genetic) to regenerate missing Operation Plans when requested. 
* **External Integration:** Requires communication with the Port Management API to obtain the list of scheduled vessel visits for a given day.

### 1.5. Input and Output Data

**Input Data:**
* date: The target date (ISO format) for which Vessel Visit Notifications should be analyzed. 
* algorithm (optional)
* The scheduling algorithm to be used if regeneration is requested.
* Supported values include:
  * daily 
  * heuristic 
  * genetic

**Output Data:**
For missing plans detection:
* A list of VVNs without associated Operation Plans, each containing:
  * vvnId 
  * vesselId 
  * eta (estimated time of arrival)

For regeneration requests:
* A complete OperationPlans aggregate containing:
  * Generated Operation Plans 
  * Applied scheduling algorithm 
  * Creation timestamp 
  * Author (operator)
  * Associated VVNs

---

## 2. Design - System Sequence Diagrams (SSD)

### 2.1. Level 1 - System Overview
This diagram shows the interaction between the Operator and the System as a black box.

![Level 1 SSD](c4_model/level_1/process-view.svg)

### 2.2. Level 2 - System Communication
Focuses on the interaction between the SPA, OEM Backend, and the validation of pending tasks.

![Level 2 SSD](c4_model/level_2/process-view.svg)

### 2.3. Level 3 - Implementation Detail

#### Frontend (Angular)
The interaction between `VveCompleteComponent`, `VesselVisitExecutionService`, and the API.

![Level 3 SSD](c4_model/level_3/frontend-process-view.svg)

#### OEM Backend (Node.js/OEM)
Detailed flow between `VVEController`, `VVEService`, `VVERepo`, and `ComplementaryTaskRepo`.

![Level 3 SSD](c4_model/level_3/operations-management-process-view.svg)

### 2.4. Level 4 - Technical Detail (Logic Flow)

#### Frontend (Angular)
Detailed view of normalization, loading states, and SweetAlert2 integration.

![Level 4 SSD](c4_model/level_4/frontend-process-view.svg)

#### OEM Backend (Node.js/OEM)
The internal process within `VVEService` to cross-check tasks and invoke Domain Logic (`vve.completeExecution`).

![Level 4 SSD](c4_model/level_4/operations-management-process-view.svg)

---

## 3. Implementation Remarks

* **Domain-Driven Design:** The detection of missing Operation Plans is encapsulated in the OperationPlans domain logic. The aggregate is responsible for identifying which Vessel Visit Notifications (VVNs) do not yet have an associated Operation Plan for a given day and algorithm, ensuring consistency between planning data and execution data.
* **Separation of Concerns:** The responsibility of identifying missing plans is separated from the planning generation logic. The service first queries existing plans, compares them against the list of known VVNs, and only then decides whether regeneration is required.
* **Controlled Regeneration:** Regeneration of Operation Plans is only triggered explicitly by the operator. When triggered, all existing plans for the selected date are removed and replaced with newly generated ones, ensuring consistency and avoiding partial or duplicated schedules.
* **Audit and Traceability:** Each regenerated plan records metadata such as creation timestamp, selected algorithm, and responsible user, allowing traceability of operational decisions.
* **Safety Mechanisms:** The system prevents silent overwriting of data. A regeneration action always requires explicit confirmation from the operator, and the backend validates the request before performing any destructive operation.

---

## 4. Testing Strategy

* **Unit Tests (Domain & Service Layer):**
    * Validate that the system correctly identifies missing Operation Plans by comparing existing plans with available Vessel Visit Notifications. 
    * Ensure that regeneration logic correctly removes previous plans before persisting new ones. 
    * Verify that invalid regeneration attempts (e.g., missing date, unsupported algorithm) return proper validation errors. 
    * Confirm that metadata such as author, timestamp, and algorithm are correctly stored during regeneration.
  
* **Integration Tests:**
    * Validate the GET /api/oem/operation-plans/missing endpoint returns all VVNs without associated Operation Plans. 
    * Validate the POST /api/oem/operation-plans/regenerate endpoint:
      * Successfully regenerates plans when valid input is provided. 
      * Returns an error when attempting to regenerate without required parameters. 
      * Properly overwrites existing plans for the same day. 
    * Ensure integration with the Planning service (mocked or real) correctly resolves vessel, visit, and scheduling data.

* **Integration Tests:**
  * Simulate a complete operator workflow:
    * Fetch missing plans. 
    * Trigger regeneration using a selected algorithm. 
    * Verify that newly generated plans appear in the system. 
  * Confirm that regenerated plans are reflected immediately in the UI and that warnings about overwriting previous plans are displayed correctly.