namespace APBA_PortManagementAPI.Backend.Domain.Enums
{
    /// <summary>
    /// Types of cargo that a vessel can carry.
    /// Used to determine handling procedures, safety requirements, and inspection policies.
    /// </summary>
    public enum CargoType
    {
        /// <summary>
        /// General cargo — standard goods with no special handling requirements.
        /// </summary>
        General,

        /// <summary>
        /// Reefer cargo — refrigerated goods that require temperature control.
        /// </summary>
        Reefer,

        /// <summary>
        /// Hazardous materials — cargo classified as hazardous but not necessarily explosive.
        /// </summary>
        Hazmat,

        /// <summary>
        /// Oversize cargo — items exceeding standard container dimensions or weight limits.
        /// </summary>
        Oversize,

        /// <summary>
        /// Dangerous cargo — includes explosive, flammable, radioactive, or other high-risk materials.
        /// Requires strict safety procedures and security checks.
        /// </summary>
        Dangerous
    }
}