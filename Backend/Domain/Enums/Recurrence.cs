namespace APBA_PortManagementAPI.Backend.Domain.Enums
{
    /// <summary>
    /// Defines how a shift or schedule recurs over time.
    /// </summary>
    public enum Recurrence
    {
        /// <summary>
        /// The shift does not repeat.
        /// </summary>
        None,

        /// <summary>
        /// The shift repeats weekly.
        /// </summary>
        Weekly
    }

}