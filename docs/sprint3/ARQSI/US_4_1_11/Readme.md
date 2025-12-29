# US 4.1.11 - Mark a VVE as Completed

## 1. Requirements Engineering

### 1.1. User Story Description

As a Logistics Operator, I want to mark a Vessel Visit Execution (VVE) as completed by recording the vessel’s unberth time and port departure time, so that the visit lifecycle is correctly closed and operational statistics can be derived.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* The system must allow closing the lifecycle of a vessel's stay in the port.
* This involves recording actual timestamps for the vessel leaving the dock (unberth) and exiting port limits (departure).
* Once completed, the record becomes read-only to ensure data integrity for future audits and statistics.

**From the client clarifications:**
* **Question:** Pode-se completar uma VVE se ainda houver tarefas de carga ou descarga a decorrer?
* **Answer:** Não. A conclusão de uma VVE só é permitida se todas as operações de carga (cargo operations/tasks) associadas estiverem registadas como finalizadas (status 'completed').
* **Question:** O que acontece se os horários inseridos forem inconsistentes (ex: partida antes da chegada)?
* **Answer:** O sistema deve validar a cronologia: o tempo de desatracação deve ser posterior à atracação, e o tempo de partida deve ser posterior à desatracação.

### 1.3. Acceptance Criteria

* **AC1:** The SPA must provide an option to mark a VVE as “Completed”.
* **AC2:** To complete a VVE, the following information must be recorded: `Actual unberth time` and `Actual port departure time`.
* **AC3:** Completion is only allowed if all associated cargo operations are recorded as finished.
* **AC4:** Once completed, the VVE becomes read-only (locked).
* **AC5:** The action must be logged (audit trail) with timestamp and responsible user.

### 1.4. Found out Dependencies

* **US 4.1.7** – Register Vessel Visit Execution: Required to ensure that execution records exist before they can be queried. 
* **US 4.1.8** – Register Berthing Information: Required to compute waiting and occupancy times. 
* **US 4.1.11** – Complete Vessel Visit Execution: Required to calculate final turnaround times.

### 1.5. Input and Output Data

**Input Data:**
* from – Start date for filtering results. 
* to – End date for filtering results. 
* vesselId – Identifier of the vessel. 
* status – Execution status (e.g., IN_PROGRESS, COMPLETED).

* **Output Data:**
* id – Unique identifier of the VVE. 
* vvnId – Vessel Visit reference. 
* vesselId – Vessel identifier. 
* status – Current execution status. 
* actualArrivalTime – Timestamp of vessel arrival. 
* actualBerthTime – Timestamp of berthing. 
* actualUnberthTime – Timestamp of unberthing. 
* actualDepartureTime – Timestamp of port departure. 
* waitingForBerthingMinutes – Time between arrival and berthing. 
* berthOccupancyMinutes – Time spent occupying the berth. 
* turnaroundMinutes – Total time spent in port.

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

* **Domain-Driven Design:** The chronological validation and status locking are encapsulated within the `VesselVisitExecution` aggregate root, preventing invalid state transitions.
* **Audit Trail:** Every completion uses the `AuditInfo` value object to record the operator's email and the specific timestamps for traceability.
* **Read-Only Enforcement:** Once the status is `COMPLETED`, the repository's `save` method and the service's validation layer prevent further modifications.
* **Service Orchestration:** The `VVEService` acts as an orchestrator, querying the `ComplementaryTaskRepo` before allowing the `VVERepo` to persist the completion.

---

## 4. Testing Strategy

* **Unit Tests (Domain):**
    * Ensure `completeExecution` throws error if `departure < unberth`.
    * Ensure `completeExecution` throws error if `unberth < berth`.
    * Ensure status cannot be changed once it is `COMPLETED`.
* **Unit Tests (Service):**
    * Mock `TaskRepo` to return pending tasks and verify that VVE completion fails.
    * Mock `TaskRepo` to return only completed tasks and verify VVE completion success.
* **Integration Tests:**
    * Validate the `PATCH /api/oem/vves/:id/complete` endpoint returns 400 when cargo operations are unfinished.