namespace APBA_PortManagementAPI.Domain.Resources.Dtos
{
    /// <summary>
    /// DTO used when creating a new Resource entity.
    /// Contains all optional and mandatory parameters
    /// accepted by the <see cref="Resource"/> constructor.
    /// </summary>
    public class CreatingResourceDto
    {
        /// <summary>
        /// Optional identifier.
        /// If not provided, the system generates one automatically.
        /// </summary>
        public string? Id { get; set; }

        /// <summary>
        /// Resource name (mandatory).
        /// Example: "STS Crane 01".
        /// </summary>
        public string Name { get; set; } = null!;

        /// <summary>
        /// Type of resource (mandatory).
        /// Example: "STS_CRANE", "TRUCK", etc.
        /// </summary>
        public string ResourceType { get; set; } = null!;

        /// <summary>
        /// Operational availability (optional).
        /// Defaults to "Active" if not provided.
        /// </summary>
        public string? Availability { get; set; }

        /// <summary>
        /// System-level active flag (optional).
        /// Defaults to true.
        /// </summary>
        public bool? Active { get; set; }

        /// <summary>
        /// Setup time (optional, in minutes).
        /// </summary>
        public int? SetupMinutes { get; set; }

        /// <summary>
        /// Optional setup description.
        /// </summary>
        public string? SetupDescription { get; set; }

        /// <summary>
        /// Optional capacity — containers handled per hour.
        /// </summary>
        public float? ContainersPerHour { get; set; }

        /// <summary>
        /// Optional capacity — containers handled per trip.
        /// </summary>
        public float? ContainersPerTrip { get; set; }

        /// <summary>
        /// Optional capacity — average speed (km/h).
        /// </summary>
        public float? AvgSpeedKmPerHour { get; set; }

        /// <summary>
        /// Optional unavailability window start date/time (UTC).
        /// </summary>
        public DateTime? UnavailStartUtc { get; set; }

        /// <summary>
        /// Optional unavailability window end date/time (UTC).
        /// </summary>
        public DateTime? UnavailEndUtc { get; set; }

        /// <summary>
        /// Optional reason for unavailability (e.g., "Maintenance", "Contract limit").
        /// </summary>
        public string? UnavailReason { get; set; }
    }
}
