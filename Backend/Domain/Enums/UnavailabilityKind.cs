namespace APBA_PortManagementAPI.Backend.Domain.Enums
{
    /// <summary>
    /// Represents the type/kind of unavailability for a resource or staff member.
    /// </summary>
    public enum UnavailabilityKind
    {
        /// <summary>
        /// The resource or staff is unavailable due to scheduled maintenance.
        /// </summary>
        Maintenance,

        /// <summary>
        /// The resource or staff is unavailable due to contract limitations.
        /// </summary>
        ContractLimit,

        /// <summary>
        /// The resource or staff is unavailable due to personal leave or vacation.
        /// </summary>
        Leave,

        /// <summary>
        /// The resource or staff is unavailable due to training sessions.
        /// </summary>
        Training,

        /// <summary>
        /// Other unspecified reasons for unavailability.
        /// </summary>
        Other
    }
}