namespace APBA_PortManagementAPI.Domain.Enums
{

    /// <summary>
    /// Represents the availability status of an entity, such as Operational Staff or Resource.
    /// Indicates whether the entity is currently available, inactive, or out of service.
    /// </summary>
    public enum AvailabilityType
    {
        /// <summary>
        /// The entity is currently active and available for assignments.
        /// </summary>
        Active,

        /// <summary>
        /// The entity is temporarily inactive (e.g., on leave, unavailable for scheduling).
        /// </summary>
        Inactive,

        /// <summary>
        /// The entity is out of service (e.g., under maintenance or permanently unavailable).
        /// </summary>
        OutOfService
    }
}