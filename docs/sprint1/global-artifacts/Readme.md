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

#### **Business Transactions**

* **VesselVisitNotification**  
  Notification related to the visit of a vessel, potentially involving authorization actions and communication with the port terminal.

* **CargoOperation**  
  Transaction dealing with the loading and unloading operations of containers and cargo at the port.

* **ResourceAllocation**  
  Transaction related to the allocation of physical resources (such as cranes and tractors) and human resources (such as operational staff) to various operations at the port terminal.

#### **Transaction Records**

* **Vessel**  
  Record detailing information about a vessel, such as type, IMO, and name.

* **VesselType**  
  Record of vessel types and their characteristics, such as TEU capacity and dimensions.

* **Dock**  
  Record detailing dock information, such as code, name, length, and depth.

* **StorageArea**  
  Record of storage areas within the terminal, including maximum capacity and current occupancy.

* **ShippingAgent**  
  Record of the shipping agent’s details, such as tax number and associated representatives.

* **Representative**  
  Record of the shipping agent representative’s details, such as name, citizen number, and contact information.

#### **Roles of People or Organizations**

* **PortAuthorityOfficer**  
  Officer of the port authority responsible for managing port operations, supervision, and authorizations.

* **ShippingAgentRepresentative**  
  Representative of the shipping agent responsible for communication with the port and managing the vessel visits.

* **OperationalStaff**  
  Operational staff members responsible for the practical operations of cargo handling, container movement, etc.

* **LogisticsOperator**  
  Logistics operator managing cargo handling operations, resource allocation, and storage management.



#### **Noteworthy Events**

* **NotificationSubmitted**  
  Event triggered when a vessel visit notification is submitted to the system.

* **NotificationReviewed**  
  Event triggered when the submitted notification is reviewed by the port authority, potentially resulting in approval or revision of details.

* **VesselDocked**  
  Event triggered when a vessel arrives at the port and is officially docked at a berth.

* **CargoUnloaded**  
  Event triggered when cargo is unloaded from a vessel or container, completing a cargo operation.

## 4. Design

### 4.1. Realization

The domain model is divided into **Bounded Contexts** to reflect different functional areas of the system:

- **Vessel Aggregate** → Manages vessel information, vessel types, and visits.
    - **Classes**: **Vessel**, **VesselType**, **VesselVisit**.

- **Shipping Agent Aggregate** → Manages shipping agents and their representatives.
    - **Classes**: **ShippingAgent**, **ShippingAgentRepresentative**.

- **Resource Aggregate** → Manages physical resources (such as cranes and tractors) and human resources (operational staff).
    - **Classes**: **Resource**, **OperationalStaff**, **Qualifications**.

- **Operations Aggregate** → Manages operations within the port, such as docks, storage areas, and container movements.
    - **Classes**: **Dock**, **StorageArea**, **CargoManifest**.

- **Access & Identity Aggregate** → Manages users and their roles, as well as authentication and authorization processes.
    - **Classes**: **User**, **Role**, **Authentication** (this part can be defined or adjusted as needed).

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