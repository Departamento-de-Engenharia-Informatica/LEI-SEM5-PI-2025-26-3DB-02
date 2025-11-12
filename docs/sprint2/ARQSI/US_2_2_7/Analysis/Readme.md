# US2.2.7 – Review pending Vessel Visit Notifications

## 2. Analysis

### 2.1. Relevant Domain Model Excerpt

![Domain Model](svg/domain-model.png)

This diagram presents the updated domain model for **Vessel Visit Notifications**, specifically tailored to support the review, approval, and rejection of pending notifications by Port Authority Officers. It includes all relevant data required to fulfill the user story and meet operational needs, such as vessel identity, dock assignment, decision tracking, and notification status.

While a general domain model provides a high-level view of entities and relationships, this excerpt focuses on the internal structure of the **VesselVisit** aggregate. It highlights the key attributes and operations needed to support real-world review workflows, such as:

- `Vessel` reference (including IMO and Name)
- `ScheduledDock`
- `Status` (Pending, Approved, Rejected)
- `DecisionBy` (OfficerId)
- `DecisionDate`
- `RejectionReason`
- Methods `Approve(dock: Dock)` and `Reject(reason: String)`

Including this level of detail is important because:

- It ensures that all functional requirements for reviewing vessel visit notifications are met.
- It enforces correct assignment of docks and status updates during approval.
- It supports logging decisions for auditing purposes, including officer ID, timestamp, and outcome.
- It validates vessel information (IMO format, vessel type, and operator) before approval or rejection.

### 2.2. Relevant Use Case Diagram

![Use Case Diagram](svg/use-case-diagram.png)

This diagram presents the main use cases for **Vessel Visit Management**, highlighting the interactions of the **Port Authority Officer** with the system. It shows how review, approval, rejection, dock assignment, and decision logging operations are supported, ensuring compliance with business rules and domain invariants.

#### **Explanation of the model elements**

- **VesselVisit** (`<<Entity>>`): Central entity in visit management. Each visit record includes:
    - `Id`: Unique identifier for the visit notification.
    - `Vessel`: Reference to the vessel being scheduled.
    - `Status`: Enum indicating the current state (`Pending`, `Approved`, `Rejected`).
    - `ScheduledDock`: Optional dock assigned upon approval.
    - `DecisionBy`: OfficerId who made the decision.
    - `DecisionDate`: Timestamp of the decision.
    - `RejectionReason`: Mandatory if the visit is rejected.
    - `Approve(dock: Dock)`: Domain operation to approve a visit and assign a dock.
    - `Reject(reason: String)`: Domain operation to reject a visit with justification.

- **Vessel** (`<<Entity>>`): Contains key vessel attributes such as `IMO` and `Name`. These are essential for validation and accurate identification of vessels in notifications.

- **Dock** (`<<Entity>>`): Represents available docking locations where vessels can berth temporarily. Assigned during approval.

- **VisitStatus** (`<<Enum>>`): Tracks notification status (`Pending`, `Approved`, `Rejected`).

- **OfficerId** (`<<ValueObject>>`): Represents the port officer responsible for decisions, including `Id` and `Name`.

This domain view ensures that all required data for reviewing vessel visit notifications is readily accessible, while maintaining clear separation of responsibilities between the **VesselVisit** aggregate and its related entities and value objects.

### 2.3. Other Remarks

This version of the domain model emphasizes **operational integrity and auditing** for vessel visit notifications. The design ensures:

- **Reliable review, approval, and rejection** of vessel visits in compliance with business rules.
- **Automatic validation** of vessel information, including IMO format and operator details.
- **Clear separation of concerns**, keeping decision logic within the VesselVisit aggregate.
- **Auditability**: all decisions are logged with officer ID, timestamp, and outcome.
- **Future extensibility**, such as integrating with scheduling systems or additional dock attributes.

The model is now prepared to support full review workflows, ensuring consistent, accurate, and auditable vessel visit records for operational use.
