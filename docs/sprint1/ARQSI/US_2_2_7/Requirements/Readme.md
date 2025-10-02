# US2.2.7 - Review pending Vessel Visit Notifications

## 1. Requirements Engineering

### 1.1 User Story Description

As a Port Authority Officer, I want to review pending vessel visit notifications and approve or reject them, so that vessels are scheduled correctly and records are validated before berthing.

### 1.2 Customer Specifications and Clarifications

The system must allow:

* **Reviewing Pending Vessel Visit Notifications**
    * Retrieve a list of pending vessel visits.
    * Each vessel record must include key attributes: IMO number, vessel name, vessel type, and operator/owner.
    * Vessel records must be searchable by IMO number, name, or operator.

* **Approving a Vessel Visit**
    * Assign a temporary dock for berthing.
    * Update the status to APPROVED.
    * Log the decision with officer ID, timestamp, and outcome.
    * Return confirmation of approval.

* **Rejecting a Vessel Visit**
    * Provide a justification for rejection (e.g., missing information).
    * Update the status to REJECTED.
    * Log the decision with officer ID, timestamp, and outcome.
    * Return confirmation of rejection.

* **Validating IMO**
    * The system must validate that the IMO number follows the official format (seven digits with a check digit).
    * Invalid IMO numbers must result in rejection of the notification.

**Clarifications:**

* **Q: Can a notification be approved without assigning a dock?**
    * A: No, assigning a temporary dock is mandatory when approving a visit.

* **Q: Can a rejected notification be resubmitted?**
    * A: Yes, the shipping agent representative may update the notification for a new decision.

* **Q: Are all decisions logged?**
    * A: Yes, for auditing purposes, including officer ID, timestamp, and outcome.

### 1.3 Acceptance Criteria

* **AC1**: The system provides a list of pending vessel visit notifications including IMO, name, type, and operator.
* **AC2**: Officers can approve notifications, assigning a dock and updating the status.
* **AC3**: Officers can reject notifications, providing justification and updating the status.
* **AC4**: Decisions are logged with officer ID, timestamp, and outcome for auditing.
* **AC5**: Notifications with invalid IMO numbers are rejected automatically.
* **AC6**: Vessel records are searchable by IMO number, name, or operator.

### 1.4 Updated Dependencies

* **US2.2.2 – Vessel Registration and Update**
    * Approved or rejected vessel visit notifications reference existing vessels.
    * IMO, vessel type, and operator data must exist and be validated.
    * Ensures only registered vessels are scheduled for visits.

* **US2.2.3 – Dock Management**
    * Temporary docks must exist and be available for assignment during approval.
    * Supports operational constraints and berthing capacity checks.

* **US2.2.5 – Shipping Agent Organizations**
    * Operators/owners of vessels must be registered shipping agent organizations.
    * Ensures that visit notifications are associated with valid organizations.

* **US2.2.1 – Vessel Type Management** *(indirect dependency)*
    * Vessel type data is needed for display and validation within the notification.
    * Ensures that vessel types referenced in notifications are consistent with the system’s definitions.

* **US2.2.4 – Storage Area Context (optional context)**
    * Dock assignment may indirectly reference storage areas for cargo operations.
    * Not mandatory for approval but relevant for operational planning.

* **US2.2.8 / US2.2.9 – Vessel Visit Notification Submission and Updates**
    * Notifications must exist and be submitted by shipping agent representatives.
    * Supports resubmission in case of rejection and ensures workflow consistency.

* **US2.2.6 – Representatives of Shipping Agents** *(contextual dependency)*
    * Officer decisions (approve/reject) impact representatives’ notifications and their ability to update them.
    * Ensures correct linkage between notifications and submitting individuals.

### 1.5 Input and Output Data

**Input Data:**

* Typed data:
    * Vessel Visit ID, IMO, vessel name, vessel type, operator, ETA, ETD.
* Selected data:
    * Dock selection (when approving).
    * Rejection justification (when rejecting).

**Output Data:**

* Confirmation of approval or rejection.
* Updated status of Vessel Visit Notification (APPROVED/REJECTED).
* Logged decision with timestamp and officer ID.
* API status codes: 200 OK, 404 Not Found, 400 Bad Request (invalid IMO).

### 1.6 System Sequence Diagram (SSD)

![Sequence Diagram](svg/sequence-diagram.png)
