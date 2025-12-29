# US 4.1.6 - Query Resource Allocation Time Over a Given Period

## 1. Requirements Engineering

### 1.1. User Story Description

As a Logistics Operator, I want to query, for a given period, the total allocation time of a specific resource (e.g., crane, dock, or staff), so that I can assess resource utilization and workload distribution.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* The system must allow the analysis of resource workload to optimize port operations.
* This includes tracking how long specific assets (cranes, docks) or human resources (staff) are occupied by scheduled operations.
* Data must be aggregated from validated and saved Operation Plans to ensure that the utilization metrics reflect actual planned work rather than temporary previews.

**From the client clarifications:**
* **Question:** No cálculo do tempo de alocação, devem ser considerados planos que ainda estão em rascunho (preview)?
* **Answer:** Não. Apenas planos de operação que foram efetivamente "guardados" (persistidos) no sistema devem ser contabilizados para métricas de utilização e distribuição de carga de trabalho.
* **Question:** O que deve acontecer se eu consultar um ID de um recurso mas selecionar o tipo errado (ex: ID de uma grua com o tipo 'staff')?
* **Answer:** O sistema deve validar a compatibilidade. Se o ID existir mas não pertencer à categoria selecionada, deve ser reportado um erro de incompatibilidade para evitar métricas ambíguas.

### 1.3. Acceptance Criteria

* **AC1:** The REST API must provide endpoints aggregating Operation Plan data by resource and period.
* **AC2:** Returned data must include total allocated time and the total number of operations.
* **AC3:** The SPA must display results in a summary table.
* **AC4:** Data must only include saved (persisted) Operation Plans.
* **AC5:** The calculation must consider the time window defined by `startHour` and `endHour` for each operation associated with the resource.

### 1.4. Found out Dependencies

* **US 4.1.4 / 4.1.5:** Dependency on the existence of persisted operation plans in the OEM database.
* **Master Data:** Dependency on valid identifiers for resources (Cranes, Docks, Staff) managed in other system modules.

### 1.5. Input and Output Data

**Input Data (Query Parameters):**
* `resourceId`: Unique identifier of the resource.
* `type`: Resource category (`crane`, `dock`, `staff`).
* `startDate`: Start of the analysis period (YYYY-MM-DD).
* `endDate`: End of the analysis period (YYYY-MM-DD).

**Output Data (JSON Response):**
* `resourceId`: The analyzed resource.
* `totalAllocatedHours`: Sum of all allocated hours.
* `numberOfOperations`: Total count of operations.
* `associatedPlans`: Detailed list of each operation (ID, VVN, Vessel, Schedule, Delays).
* `vvnIdsAssociated`: List of associated Vessel Visit Notifications.

---

## 2. Design - System Sequence Diagrams (SSD)

### 2.1. Level 1 - System Overview
This diagram shows the interaction between the Operator and the System as a black box.

![Level 1 SSD](c4_model/level_1/process-view.svg)

### 2.2. Level 2 - System Communication
Focuses on the interaction between the SPA (Frontend) and the OEM (Backend).

![Level 2 SSD](c4_model/level_2/process-view.svg)

### 2.3. Level 3 - Implementation Detail

#### Frontend (Angular)
The interaction between Component, Service, and API.

* **Step 1:** Component triggers `onAnalyze()`.
* **Step 2:** Service executes `HttpClient.get()`.
* **Step 3:** Component subscribes and processes UI formatting (`formatSchedule`, `formatDelay`).

![Level 3 SSD](c4_model/level_3/frontend-process-view.svg)

#### OEM Backend (Node.js/OEM)
Detailed flow between Controller, Service, and Repository.

* **Step 1:** Service calls `Repo.findByDateRange()`.
* **Step 2:** Repo hydrates the Aggregate with its Items from MongoDB.
* **Step 3:** Service iterates through the list, applies filters, and sums durations.

![Level 3 SSD](c4_model/level_3/operations-management-process-view.svg)

### 2.4. Level 4 - Technical Detail (Logic Flow)

#### Frontend (Angular)
Detailed view of normalization, loading states, and SweetAlert2 integration.

![Level 4 SSD](c4_model/level_4/frontend-process-view.svg)

#### OEM Backend (Node.js/OEM)
The internal process within `OperationPlansService` (OEM), the core logic follows these steps:
1.  **Validation**: Verify if the `resourceId` is compatible with the requested `type`.
2.  **Looping**: Iterate through the list of `OperationPlans` aggregates.
3.  **Matching**: For each plan item, check if the resource is present.
4.  **Summation**: If matched, $TotalHours = TotalHours + (endHour - startHour)$.
5.  **Collection**: Add the operation details to the `associatedPlans` array for the DTO.

![Level 4 SSD](c4_model/level_4/operations-management-process-view.svg)

---

## 3. Implementation Remarks

* **Data Integrity:** The system ensures that $endHour \ge startHour$ during aggregation.
* **Performance:** Uses indexed queries on `targetDay` in MongoDB to optimize retrieval over large periods.
* **UI/UX:** Utilizes **SweetAlert2** for elegant error handling and success feedback.

---

## 4. Testing Strategy

* **Unit Tests (Service):**
    * Test aggregation with multiple plans for the same resource.
    * Verify that plans outside the date range are ignored.
    * Verify error when ID exists but type is mismatched.
* **Integration Tests:**
    * Validate the REST endpoint returns the correct JSON structure.