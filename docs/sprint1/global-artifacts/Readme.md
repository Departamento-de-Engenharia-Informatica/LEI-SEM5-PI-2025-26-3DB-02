# Project – APBA Smart Port Management System

## 1. Context

The **Autoridad Portuaria Bahía de Algeciras (APBA)** is one of the busiest ports in Europe, strategically located in southern Spain.
Its role is to manage vessel arrivals, cargo operations, storage, and logistics in an efficient and sustainable way.

The goal of this project is to design and implement a **Smart Port Management System**, providing digital support for:

- Vessel visit notifications (creation, review, approval/rejection). 
- Vessel, dock, and storage area management. 
- Shipping agent organizations and representatives registration. 
- Operational resources management (staff, equipment, qualifications). 
- Decision support for scheduling and logistics optimization.

The system follows **Domain-Driven Design (DDD)** principles and is organized in Bounded Contexts to ensure modularity and scalability.

## 2. Requirements

The system must provide:
- Registration and management of **vessels, vessel types, and visit notifications**. 
- Registration of **agents, representatives, and organizations** operating in the port. 
- Management of **docks, storage areas, staff, and equipment**.
- Review and approval workflows controlled by the Port Authority. 
- Compliance with real-world port operation constraints.

**Acceptance Criteria:**

- AC1: All main entities (vessels, docks, storage, agents, notifications, staff, equipment) must be modeled in the domain. 
- AC2: The system must enforce validation rules (IMO numbers, capacities, qualifications, etc.). 
- AC3: A UML Domain Model must be created and iteratively refined. 
- AC4: APIs must allow CRUD operations over core entities and workflows. 
- AC5: Documentation must include PlantUML diagrams and acceptance tests.

## 3. Analysis

### Use Case Diagram (UCD)

Actors include:

- Port Authority Officer (approves/rejects notifications, manages docks/resources). 
- Shipping Agent Representative (submits and updates notifications). 
- Logistics Operator (manage qualifications and plan/schedule operations)
- System Admin (manages users and roles).

Main Use Cases:

- Register Vessel / Vessel Type 
- Submit / Update Vessel Visit Notification 
- Review & Approve/Reject Notification 
- Manage Docks & Storage Areas 
- Manage Operating Staff (create/update/deactivate)  
- Manage Physical Resources (cranes, trucks, etc.)
- Manage Qualifications 
- Plan & Schedule Operations (resource/staff allocation, sequencing)
- View Notification Status (agents & port)
- Administer Users/Roles

![Use Case Diagram](svg/use-case-diagram.svg)

### _Conceptual Class Categories_

**Business Transactions**

* VesselVisitNotification 
* CargoOperation 
* ResourceAllocation

 ---

**Transaction Records**

* Vessel 
* VesselType 
* Dock 
* StorageArea 
* ShippingAgent 
* Representative

 ---  

**Roles of People or Organizations**

* PortAuthorityOfficer 
* ShippingAgentRepresentative 
* OperatingStaff
* Logistics Operator

 ---

**Noteworthy Events**

* NotificationSubmitted 
* NotificationReviewed 
* VesselDocked 
* CargoUnloaded

 ---

## 4. Design

### 4.1. Realization

The domain model is divided into **Bounded Contexts**:

- **Vessel Management** → Vessel, VesselType, VisitNotification. 
- **Agent Management** → ShippingAgent, Representative. 
- **Resource Management** → Staff, Qualifications, PhysicalResources. 
- **Operations Management** → Docks, StorageAreas, CargoOperations. 
- **Access & Identity** → Users, Roles, Authentication.

![Domain Model](svg/domain-model.svg)

### 4.2 UML Diagrams

- Domain Model (class diagram with entities, aggregates, and relationships). 
- Sequence diagrams for main workflows (submit notification, approve notification, allocate resources).

### 4.3. Applied Patterns

- **Repository Pattern** → abstract persistence. 
- **Service Layer** → business logic encapsulation. 
- **Aggregate Root** → consistency of aggregates (e.g., VesselVisitNotification as root). 
- **Factory Method** → creation of entities like Vessel, Dock

## 5. Implementation

- Java project structured according to **DDD packages** (domain, application, infrastructure). 
- REST APIs for CRUD operations and workflows. 
- Entities annotated with `@Entity`, value objects as immutable classes. 
- JUnit tests for entities, repositories, and services.

## 6. Integration/Demonstration

- Domain model integrated with infrastructure via repository interfaces. 
- APIs tested using Postman and automated integration tests. 
- UML diagrams generated with PlantUML and stored in `/docs`. 
- Demonstration scenario:
  1. Agent submits Vessel Visit Notification. 
  2. Port Authority reviews and approves. 
  3. System allocates dock, storage area, and staff.

## 7. Observations

- The system must evolve iteratively, refining the model as new requirements emerge. 
- DDD principles ensure a ubiquitous language between the technical team and the port management domain. 
- Following Clean Architecture facilitates future integration with frameworks like Spring or external port systems.