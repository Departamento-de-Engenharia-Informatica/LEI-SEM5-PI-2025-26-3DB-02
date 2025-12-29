# US 4.1.15 - Record and Manage Complementary Tasks

## 1. Requirements Engineering

### 1.1. User Story Description

As a Logistics Operator, I want to record and manage Complementary Tasks performed during vessel visits, so that non-cargo activities (e.g., inspections, cleaning, maintenance) can be tracked and correlated with operational efficiency.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* A Complementary Task may either run in parallel with ongoing cargo operations or temporarily suspend them until concluded.
* Data collected must include categories, responsible teams, and precise time windows to track operational impact.

**From the client clarifications:**
* **Question:** O sistema deve impedir que uma equipa tenha tarefas sobrepostas?
* **Answer:** Sim. O sistema deve validar conflitos de horários (scheduling conflicts) para a equipa responsável, garantindo que uma equipa não está alocada a duas tarefas complementares ao mesmo tempo.
* **Question:** Como é determinado se a tarefa impacta as operações?
* **Answer:** Se a visita do navio (VVE) estiver em curso (`IN_PROGRESS`), a tarefa é registada como tendo impacto operacional. Se a VVE estiver suspensa ou completa, o impacto é avaliado de forma diferente.

### 1.3. Acceptance Criteria

* **AC1:** CRUD operations for Complementary Tasks must be available via the REST API.
* **AC2:** The SPA must provide a form to log/edit tasks and allow filtering/listing by vessel, date range, or status.
* **AC3:** Ongoing tasks currently impacting operations must be highlighted in the UI.
* **AC4:** Each record includes: unique ID, Category reference, responsible team, start/end timestamps, status, and the associated VVE.
* **AC5:** The system must prevent team scheduling overlaps.

### 1.4. Found out Dependencies

* **US 4.1.7 / 4.1.11:** Dependency on Vessel Visit Executions (VVE) to associate tasks.
* **Master Data:** Dependency on the catalog of Complementary Task Categories (which define default durations).

### 1.5. Input and Output Data

**Input Data:**
* `vveId`: Identifier of the vessel visit.
* `category`: Category code (e.g., "Inspection", "Maintenance").
* `responsibleTeam`: Team identifier.
* `startTime`: Scheduled start.
* `status`: current state (ongoing, completed, canceled).

**Output Data:**
* `IComplementaryTaskDTO`: Including calculated `endTime`, `impactsOperations` flag, and enriched `vesselName`.

---

## 2. Design - System Sequence Diagrams (SSD)

### 2.1. Level 1 - System Overview
Shows the CRUD lifecycle and filtering as a black box interaction.

![Level 1 SSD](c4_model/level_1/process-view.svg)

### 2.2. Level 2 - System Communication
Focuses on the interaction between SPA and OEM, highlighting category validation and conflict checks.

![Level 2 SSD](c4_model/level_2/process-view.svg)

### 2.3. Level 3 - Implementation Detail

#### Frontend (Angular)
Details the interaction between the Create, List, and Edit components using the shared service.

![Level 3 Frontend](c4_model/level_3/frontend-process-view.svg)

#### OEM Backend (Node.js/Typedis)
Orchestration between Service and multiple Repositories (VVE, Category, Task).

![Level 3 Backend](c4_model/level_3/operations-management-process-view.svg)

### 2.4. Level 4 - Technical Detail (Logic Flow)

#### Frontend (Angular)
Detailed view of style processing (`getStatusClass`), loading states, and state navigation between list and edit.

![Level 4 Frontend](c4_model/level_4/frontend-process-view.svg)

#### OEM Backend (Node.js/Typedis) - Unified Flow
Detailed technical flow of **Create**, **Update**, and **List** (Enrichment) logic.

![Level 4 Backend](c4_model/level_4/operations-management-process-view.svg)

---

## 3. Implementation Remarks

* **Team Scheduling Invariant:** The system implements a "self-excluding" conflict check during updates. This allows updating a task's status or team without the query flagging the task's own time window as a conflict.
* **Data Enrichment:** To fulfill the requirement of filtering by Vessel Name, the Service layer performs an in-memory join between VVEs and Tasks, as the underlying MongoDB collections are normalized.
* **Temporal Consistency:** The `endTime` is automatically derived from the category's standard duration, but the Domain Aggregate enforces that `endTime >= startTime` at all times.
* **UI Highlighting:** The SPA uses a custom CSS mapping (`getStatusClass`) to visually distinguish impacting tasks (ongoing) from resolved ones.

---

## 4. Testing Strategy

* **Unit Tests (Service):**
    * Validate that tasks cannot be created for VVEs in `COMPLETED` status.
    * Verify overlap detection logic (Scenario: Start inside/End outside, Start outside/End inside, Full overlap).
* **Integration Tests:**
    * Ensure the `PATCH` endpoint correctly updates status and re-calculates operational impact.
    * Verify that filtering by `vesselName` correctly returns tasks across multiple execution IDs.