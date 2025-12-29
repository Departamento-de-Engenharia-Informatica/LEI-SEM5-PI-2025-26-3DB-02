# US 4.1.10 – Search and Analyze Vessel Visit Executions

## 1. Requirements Engineering

### 1.1. User Story Description

As a Logistics Operator, I want to search and list Vessel Visit Executions (VVEs) over a given period or for a specific vessel, so that I can analyze operational performance, identify delays, and monitor port efficiency.

This functionality allows operators to retrieve historical execution data and analyze key operational metrics such as waiting times, berth occupancy, and turnaround duration.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
* The system must allow querying VVEs using different filtering criteria. 
* Filtering must support:
  * Date intervals (from / to). 
  * Vessel identifier. 
  * Execution status (e.g., IN_PROGRESS, COMPLETED). 
* The result must include operational metrics that support performance analysis.

**From the client clarifications:**
* The system should support combined filters (e.g., by date and vessel). 
* Returned records must include computed metrics, not only raw timestamps. 
* The output must be usable by analytics dashboards and operational reports.

### 1.3. Acceptance Criteria

* **AC1:** – The system must allow filtering VVEs by date interval. 
* **AC2:** – The system must allow filtering VVEs by vessel identifier. 
* **AC3:** – The system must allow filtering VVEs by execution status. 
* **AC4:** – The response must include calculated performance metrics:
  * Waiting time for berthing 
  * Berth occupancy duration 
  * Total turnaround time 
* **AC5:**– The system must return only matching records based on applied filters. 
* **AC6:**– The API must support combined filters (e.g., date range + vessel + status).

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
Shows the interaction between the user and the system when searching for Vessel Visit Executions.

![Level 1 SSD](c4_model/level_1/process-view.svg)

### 2.2. Level 2 - System Communication
Illustrates how the frontend communicates with the backend to retrieve filtered execution data.

![Level 2 SSD](c4_model/level_2/process-view.svg)

### 2.3. Level 3 - Implementation Detail

#### Frontend (Angular)
Shows how the user interacts with the interface and how search requests are sent to the backend.

![Level 3 SSD](c4_model/level_3/frontend-process-view.svg)

#### OEM Backend (Node.js/OEM)
Represents the internal flow between controller, service, and repository during data retrieval.

![Level 3 SSD](c4_model/level_3/operations-management-process-view.svg)

### 2.4. Level 4 - Technical Detail (Logic Flow)

#### Frontend (Angular)
Shows how the frontend processes filters, handles responses, and updates the UI.

![Level 4 SSD](c4_model/level_4/frontend-process-view.svg)

#### OEM Backend (Node.js/OEM)
Details the internal logic used to validate requests, compute metrics, and return results.

![Level 4 SSD](c4_model/level_4/operations-management-process-view.svg)

---

## 3. Implementation Remarks

* **Domain-Driven Design:** The retrieval of Vessel Visit Executions is encapsulated within the service layer, ensuring that filtering logic and metric computation are handled consistently and independently of presentation concerns.
* **Query-Based Filtering:** The system supports dynamic filtering by date range, vessel identifier, and execution status. These filters are applied at service level to guarantee correctness and flexibility.
* **Metric Computation:** Operational metrics such as waiting time, berth occupancy time, and turnaround time are computed dynamically based on available timestamps, ensuring accurate performance indicators without persisting redundant data.
* **Read-Only Access Pattern:** This use case enforces a strictly read-only interaction. No state changes or side effects occur during execution, preserving data integrity and historical accuracy.
* *Service-Oriented Orchestration:** TThe VVEService coordinates repository access and metric calculation, while the repository layer is solely responsible for data retrieval.

---

## 4. Testing Strategy

* **Unit Tests (Service Layer):**
    * Validate correct filtering by date range, vessel identifier, and execution status. 
    * Verify correct computation of waiting time, berth occupancy, and turnaround time. 
    * Ensure that missing timestamps result in null metric values instead of errors.

* **Integration Tests:**
    * Confirm that the GET /api/oem/vves/search endpoint returns only matching records. 
    * Validate that combined filters (date + vessel + status) return consistent and correct results. 
    * Ensure that read-only access is enforced and no data is modified during retrieval.