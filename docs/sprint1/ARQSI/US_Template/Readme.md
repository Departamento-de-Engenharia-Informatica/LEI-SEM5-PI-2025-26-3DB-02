# US 110 - As Project Manager, I want the team to elaborate a Domain Model using DDD

## 1. Context

The goal of this task is to establish a Domain Model based on Domain-Driven Design (DDD) principles,
ensuring that the system structure reflects the business requirements for the company Shodrone.
The domain model will serve as a foundation for development phases,
and the main goal is to identify the core entities, value objects, aggregates,
repositories, and services that define the domain of the system.
The model will be, for obvious reasons, iteratively refined throughout the project.

### 1.1 List of issues

#### Analysis:
- Identify the main domain concepts from the project description (Statement).
- Define entities, value objects, aggregates, repositories, and domain services.
- Ensure alignment with the DDD principles, focusing on ubiquitous language.

### Design:

- Define the bounded contexts based on system use cases:
  * Identity and Access Management (user login management)
  * Client Management (CRM, user roles)
  * Show Management (show requests, figures, sequences)
  * Drone Management (inventory, model configurations)
  * Figure Management (figure inventory, simulations)
  * Simulation and Testing (figure validation, collision detection)
- Design an initial domain model using UML class diagrams and PlantUML.
- Establish relationships between entities and aggregates.

### Implement:
- Create a domain layer in Java following DDD principles.
- Implement the core domain entities.
- Ensure the DDD structure is reflected in the project architecture.

### Test:
- Perform unit tests for domain entities and value objects.
- Verify that business rules are correctly enforced.
- Validate the correctness of aggregates and repositories through test cases.


## 2. Requirements

The Domain Model must cover entities, aggregates, value objects,
repositories and domain services that are essential to the system's operation.
It must be modeled following DDD, defining Bounded Contexts to ensure separation of responsibilities.
The initial modeling should be documented using UML (PlantUML) and made available in the repository (docs folder).
The model should be iterative, allowing refinements as new system needs are identified.

**US 110** - As Project Manager, I want the team to elaborate a Domain Model using DDD.

**Acceptance Criteria:**

- US110.1 The Domain Model must contain entities, value objects and main system aggregates, reflecting the concepts identified in Shodrone's requirements.
- US110.2 The model must be structured in Bounded Contexts, separating Customer Management, Show Management, Drone Management and Simulation.
- US110.3 A UML diagram representing the main entities and relationships must be created using PlantUML.
- US110.4 It must be possible to validate the Domain Model in future interactions, ensuring that the structure supports the defined use cases.

**Dependencies/References:**

*Regarding this requirement, we understand that it relates to...*

- US101 - Technical Constraints: The Domain Model must respect the defined technical constraints.
- US240 (example) - Drone Model Creation: The Domain model should include entities like drone models, ensuring future implementations.
- NFR02 - Technical Documentation: The Domain Model documentation must follow the guidelines established in the project, including UML diagrams and other detailed explanations.

## 3. Analysis

### Use Case Diagram (UCD)

![Use Case Diagram](svg/use-case-diagram.svg)

### _Class Category List_

**Business Transactions**

* ShowRequest
* Show
* ShowProposal
* Simulation
* ErrorDetection

 ---

**Transaction Line Items**

* Figure
* DroneType
* Drone

 ---

**Product/Service related to a Transaction or Transaction Line Item**

* Drone
* DroneType
* Figure

 ---

**Transaction Records**

* Customer
* CustomerRepresentative
* VATNumber
* Address
* Email

 ---  

**Roles of People or Organizations**

* Admin
* CRM Manager
* CRM Collaborator
* Show Designer
* Drone Tech
* CustomerRepresentative

 ---

**Noteworthy Events**

* ProposalCreated
* ProposalValidated
* ProposalAccepted
* ProposalRejected
* ShowScheduled
* SimulationStarted
* SimulationFailed 
* SimulationApproved
* CollisionDetected

 ---

**Physical Objects**

* Drone

 ---

**Descriptions of Things**

* ShowDescription
* SimulationDescription 
* ErrorDescription
* Email 
* Address 
* VATNumber 
* Duration 
* Place 
* CustomerStatus 
* CustomerType 
* FigureMode 
* FigureStatus 
* SimulationStatus 
* DroneStatus
* Role 
* Name 
* PhoneNumber 
* Password 
* FigureVersion

 ---

**Catalogs**

* Figure
* Drone
* DroneType

 ---

**Containers**

* ShowManagement
* SimulationSystem
* FigureManagement 
* DroneManagement 
* CustomerManagement 
* IdentityAndAccessManagement

 ---

**Elements of Containers**

* Figure
* Drone

 ---

**Organizations**

* Shodrone
* Customer (Company)

 ---

## Associations between conceptual classes

| **Concept (A)**            | **Association → Concept (B)**                                                                                                                                                |
|----------------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| **User**                   | has → Email <br> has → Role(s)                                                                                                                                               |
| **CustomerRepresentative** | has → Email <br> is linked to → User <br> represents → Customer                                                                                                              |
| **Customer**               | has → Email, VATNumber, Address, CustomerStatus <br> have → CustomerType <br> asks → ShowRequest <br> created/owns → Figure (exclusive) <br> has → CustomerRepresentative(s) |
| **ShowRequest**            | has → ShowStatus, Duration, NumberOfDrones, Place, ShowDescription <br> generates → ShowProposal <br> includes → Figure                                                      |
| **ShowProposal**           | has → ShowStatus, ShowRequest, Duration, NumberOfDrones, Place, ShowDescription <br> includes → Figure <br> generates → Show <br> is simulated in → Simulation               |
| **Show**                   | generated from → ShowProposal <br> consists of → Figures                                                                                                                     |
| **Figure**                 | has → FigureVersion(s) <br> composed of → DroneType <br> included in → ShowRequest, ShowProposal                                                                             |
| **FigureVersion**          | has → FigureMode, FigureStatus, Duration <br> is tested in → Simulation                                                                                                      |
| **Simulation**             | has → SimulationStatus <br> tracks → ErrorDetection <br> tests → ShowProposal, FigureVersion                                                                                 |
| **ErrorDetection**         | part of → Simulation                                                                                                                                                         |
| **Drone**                  | has → DroneType, DroneStatus, DroneModel                                                                                                                                     |
| **DroneType**              | has → Drone(s), DroneModel                                                                                                                                                   |

## 4. Design

### 4.1. Realization

The domain model follows the principles of Domain-Driven Design (DDD),
organizing responsibilities in well-defined Bounded Contexts:
- Identity & Access Management → Manages users, roles and permissions. 
- Customer Management → Controls customers and their representatives. 
- Show Management → Records show requests and proposals. 
- Figure Management → Manages the figures and their respective smulations.
- Drone Management → Manages available models and drones. 
- Simulation and Testing → Manages the figures and shows validations.

#### 4.1.1. Class Diagram - Domain Model

![Domain Model](svg/domain-model.svg)

#### 4.1.2. Sequence Diagram

To illustrate the realization of the domain model, we present the flow of creating and validating a show proposal:

![SSD - Create and Validate Show Proposal](svg/sequence-diagram1.svg)

To illustrate the realization of the domain model, we present the flow of creating / registing a new user in the system,
being a client:

![SSD - Create and Registe a new Client](svg/sequence-diagram2.svg)

### 4.3. Applied Patterns

To maintain a modular, scalable and testable design, we apply the following design patterns:

- Factory Method: Used to create entities, guaranteeing consistency in initialization.
- Repository: Maintains the separation between the domain layer and data persistence.
- Service Layer: Implement business logic without polluting domain entities.
- Aggregate Root: Ensures that root only modifies entities within an aggregate.

### 4.4. Acceptance Tests

To illustrate the realization of the domain model,
we present some tests that will be implemented to ensure that certain problems are solved:

**Test 1:** *Prevent an invalid proposal from being sent to the customer*

**Refers to US310** - The proposal must be validated before being sent.

```
@Test(expected = IllegalArgumentException.class)
public void ensureProposalCannotBeSentIfInvalid() {
    ShowProposal proposal = new ShowProposal(null, Collections.emptyList());
    proposal.validate(); // Must throw exception due to absence of figures
}
````

**Test 2:** *Ensure that a ShowRequest cannot be approved without an accepted proposal

**Refers to US317** - The ShowRequest can only be approved once the proposal has been accepted.

```
@Test
public void ensureShowRequestRemainsPendingIfNoAcceptedProposal() {
    ShowRequest showRequest = new ShowRequest(client);
    assertEquals(ShowRequestStatus.PENDING, showRequest.getStatus());

    showRequest.approve(); // Must fail because there is no accepted proposal
    assertEquals(ShowRequestStatus.PENDING, showRequest.getStatus());
}
````

**Test 3:** Ensure that a client can only accept a valid proposal

**Refers to US316** - The client can only accept well-formed proposals.

```
@Test(expected = IllegalStateException.class)
public void ensureClientCannotAcceptInvalidProposal() {
    Client client = new Client("ACME Corp");
    ShowProposal invalidProposal = new ShowProposal(client, Collections.emptyList());

    client.acceptProposal(invalidProposal); // Must throw exception
}
```

## 5. Implementation

The implementation of the Domain Model was based on the principles of Domain-Driven Design (DDD),
directly reflecting what was defined in the design phase.
The project structure follows the Bounded Contexts organization, with separate packages for:
- identityaccess (user management, roles and permissions)
- customer (customers and representatives)
- show (show requests, proposals and figures)
- drone (models and drones)
- simulation (simulations and collisions)

Each package contains:
- Entities (entities): with their own identity and specific behavior. 
- Value objects (valueobjects): without identity, immutable. 
- Repositories: interfaces that represent the abstraction of data access. 
- Services: complex business logic that does not belong to a single entity.

### 5.1 Implementation Evidence

- The project structure is in the shodrone.appN.src.main.java.domain directory, respecting the defined Bounded Contexts. 
- The main entities such as Client, ShowProposal, Drone, Simulation are implemented with their respective relationships and business rules. 
- Unit tests were used with JUnit to validate the model's main behaviors. 
- Use of @Entity, @ValueObject, and @AggregateRoot in annotations or internal conventions.

## 6. Integration/Demonstration

The Domain Model was integrated with the rest of the system in a modular way, allowing for easy reuse and testability.

### 6.1 Integration with other layers
The domain layer is decoupled from the infrastructure (e.g., database)
and is used through interfaces and application services.
The repository interfaces are ready to be implemented by frameworks such as Spring Data or JPA.
The app layer orchestrates calls to the domain, keeping the rules encapsulated.

### 6.2 Demonstration

To demonstrate the Domain Model:

- The domain-model.puml file can be rendered using PlantUML to generate the class diagram.
The SSDs can also be found in the docs/sprint1/global-artifacts/US110/puml/ folder.

## 7. Observations

- The domain model was developed with the aim of being modular and extensible, allowing for natural evolutions as new functionalities are introduced.
- Following DDD principles helped to clarify the boundaries of responsibility for each part of the system and to focus on a ubiquitous language around Shodrone's business.
- Some decisions, such as separating ClientRepresentatives from the Client entity, were made to ensure flexibility and control of permissions in future implementations.
- During development, Clean Architecture concepts were considered to facilitate integration with frameworks such as Spring.