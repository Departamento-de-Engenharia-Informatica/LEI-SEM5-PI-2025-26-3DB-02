namespace APBA_PortManagementAPI.Domain.Enums
{

    /// <summary>
    /// Represents the type/kind of unavailability for a resource or staff member.
    /// </summary>
    public enum UnavailabilityKind
    {
        /// <summary>
        /// The resource or staff is unavailable due to scheduled maintenance.
        /// </summary>
        MAINTENANCE,

        /// <summary>
        /// The resource or staff is unavailable due to contract limitations.
        /// </summary>
        CONTRACT_LIMIT,

        /// <summary>
        /// The resource or staff is unavailable due to personal leave or vacation.
        /// </summary>
        LEAVE,

        /// <summary>
        /// The resource or staff is unavailable due to training sessions.
        /// </summary>
        TRAINING,

        /// <summary>
        /// Other unspecified reasons for unavailability.
        /// </summary>
        OTHER
    }
}