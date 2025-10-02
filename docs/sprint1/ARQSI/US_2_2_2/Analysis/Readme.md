# US2.2.2 – Register and Update Vessel Records

## 2. Analysis

### 2.1. Relevant Domain Model Excerpt

![Domain Model](svg/domain-model.png)

This diagram presents the updated domain model for **Vessel Management**, specifically tailored to support the registration and updating of vessels by Port Authority Officers. It integrates all relevant data required to fulfill the user story and meet operational needs, including vessel identity, type, dimensions, capacity, and priority.

While a general domain model provides a high-level view of entities and relationships, this excerpt focuses on the internal structure of the **Vessel** aggregate. It highlights the key attributes needed to support real-world vessel registration and update workflows, such as `IMO`, `Dimensions`, and `TEU Capacity`. These elements are essential for maintaining domain invariants, enforcing uniqueness, and supporting accurate referencing in vessel visit notifications.

Including this level of detail is important because:

- It ensures that all functional requirements for vessel registration and updates are met, including validation of unique IMO numbers.
- It lays the groundwork for enforcing domain rules around vessel capacity, type, and priority.
- It supports consistent and reliable updates while preserving data integrity for downstream processes like vessel visit notifications.

### 2.2. Relevant Use Case Diagram

![Use Case Diagram](svg/use-case-diagram.png)

This diagram presents the main use cases for **Vessel Management**, highlighting the interactions of the **Port Authority Officer** with the system. It shows how vessel registration, updating, and searching operations are supported, as well as the inclusion of validation processes to maintain domain invariants such as unique IMO, valid vessel type, dimensions, capacity, and priority.


#### **Explanation of the model elements**

- **Vessel** (`<<Entity>>`): Central entity in Vessel Management. Each vessel includes core metadata used for registration and update operations:
    - `IMO`: Unique identifier for the vessel (mandatory for registration).
    - `Name`: Vessel’s registered name.
    - `Type`: Reference to the `VesselType` entity.
    - `Dimensions`: Encapsulated in `VesselDimension` (length, width, height).
    - `Capacity`: TEU capacity, represented via the `TEUcapacity` value object.
    - `Priority`: Enum indicating operational priority (`High`, `Normal`, `Low`).
    - `Update(...)`: Method to safely update vessel attributes while preserving domain invariants.

- **VesselType** (`<<Entity>>`): Defines the type of vessel, including name, description, and ID. Supports classification and validation of vessel types during registration and updates.

- **VesselDimension** (`<<ValueObject>>`): Captures vessel physical dimensions to ensure correct operational and safety constraints are respected.

- **TEUcapacity** (`<<ValueObject>>`): Represents the maximum container capacity of the vessel, critical for planning and operational logistics.

- **PriorityType** (`<<Enum>>`): Operational priority levels, used to influence scheduling and visit notifications.

This domain view ensures that all required data for vessel registration and update is readily accessible, while maintaining clear separation of responsibilities between the **Vessel** aggregate and its related value objects and enums.

### 2.2. Other Remarks

This version of the domain model emphasizes **data integrity and domain invariants** for vessel management. The design ensures:

- **Reliable and safe registration/updating** of vessel data in compliance with business rules.
- **Clear separation of concerns**, maintaining the Vessel aggregate as the sole authority for vessel-related logic.
- **Future extensibility**, such as supporting additional vessel attributes, operational flags, or integration with visit notification workflows.

The model is now prepared to support both registration and update operations, ensuring consistent and accurate vessel records for operational use.
