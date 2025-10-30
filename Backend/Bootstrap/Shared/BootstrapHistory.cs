namespace APBA_PortManagementAPI.Backend.Bootstrap.Shared
{
    /// <summary>
    /// Persistence record indicating that a bootstrapper has run.
    /// </summary>
    /// <remarks>
    /// Used by the orchestrator to ensure each bootstrapper executes
    /// at most once per profile.
    /// </remarks>
    public class BootstrapHistory
    {
        /// <summary>
        /// Surrogate primary key.
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// The unique bootstrapper name that was executed.
        /// </summary>
        public string BootstrapperName { get; set; } = null!;

        /// <summary>
        /// The profile under which the bootstrapper ran (e.g., "dev", "prod").
        /// </summary>
        public string Profile { get; set; } = "default";

        /// <summary>
        /// UTC timestamp when the bootstrapper completed.
        /// </summary>
        public DateTime RanAtUtc { get; set; } = DateTime.UtcNow;
    }
}