namespace APBA_PortManagementAPI.Backend.Domain.Logging
{
    /// <summary>
    /// Represents an audit log entry for vessel dock reassignments.
    /// This entity tracks who changed a vessel's location, when it happened, 
    /// and the technical justification for the move.
    /// </summary>
    public class RebalanceLog
    {
        /// <summary>
        /// Gets or sets the unique identifier for this log entry.
        /// </summary>
        public Guid Id { get; set; } = Guid.NewGuid();

        /// <summary>
        /// Gets or sets the exact timestamp (UTC) when the reassignment was performed.
        /// </summary>
        public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;

        /// <summary>
        /// Gets or sets the Unique User ID (GUID/String) of the officer who authorized the change.
        /// Resolved from the Users table based on the authenticated email.
        /// </summary>
        public string OfficerId { get; set; } = null!;

        /// <summary>
        /// Gets or sets the display name or username of the officer for reporting purposes.
        /// </summary>
        public string OfficerUsername { get; set; } = null!;

        /// <summary>
        /// Gets or sets the unique identifier of the Vessel Visit that was reassigned.
        /// </summary>
        public string VisitId { get; set; } = null!;

        /// <summary>
        /// Gets or sets the Vessel's International Maritime Organization (IMO) number for cross-referencing.
        /// </summary>
        public string VesselImo { get; set; } = null!;

        /// <summary>
        /// Gets or sets the identifier of the dock where the vessel was originally assigned.
        /// </summary>
        public string OriginalDockId { get; set; } = null!;

        /// <summary>
        /// Gets or sets the identifier of the new dock assigned after the rebalancing process.
        /// </summary>
        public string UpdatedDockId { get; set; } = null!;

        /// <summary>
        /// Gets or sets the technical justification provided by the optimization algorithm 
        /// (e.g., "Better resource density" or "Congestion reduction").
        /// </summary>
        public string Reason { get; set; } = null!;

        /// <summary>
        /// Gets or sets the IP address of the client that triggered the reassignment request.
        /// </summary>
        public string IpAddress { get; set; } = null!;
    }
}