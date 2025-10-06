using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.OperatingStaff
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
        ACTIVE,

        /// <summary>
        /// The entity is temporarily inactive (e.g., on leave, unavailable for scheduling).
        /// </summary>
        INACTIVE,

        /// <summary>
        /// The entity is out of service (e.g., under maintenance or permanently unavailable).
        /// </summary>
        OUT_OF_SERVICE
    }

}