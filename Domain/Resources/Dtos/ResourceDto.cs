namespace APBA_PortManagementAPI.Domain.Resources.Dtos
{
    /// <summary>
    /// Data Transfer Object representing a resource entity for read and update operations.
    /// Mirrors the <see cref="Resource"/> aggregate, but with scalar types
    /// suitable for serialization (enums as strings, value objects flattened).
    /// </summary>
    public class ResourceDto
    {
        /// <summary>
        /// Unique identifier of the resource.
        /// In the domain model, this is a <see cref="StringId{Resource}"/>.
        /// </summary>
        public string Id { get; set; } = null!;

        /// <summary>
        /// Human-readable name (e.g., "STS Crane #1").
        /// Corresponds to the value object <see cref="Name"/>.
        /// </summary>
        public string Name { get; set; } = null!;

        /// <summary>
        /// System-level active flag (true = visible/usable in system).
        /// Not the same as the operational availability.
        /// </summary>
        public bool Active { get; set; }

        /// <summary>
        /// Operational availability status.
        /// Possible values: "Active", "Unavailable", "OutOfService".
        /// </summary>
        public string Availability { get; set; } = null!;

        /// <summary>
        /// Resource kind (e.g., "STS_CRANE", "YARD_CRANE", "TRUCK", "TERMINAL_TRACTOR", "OTHER").
        /// </summary>
        public string ResourceType { get; set; } = null!;

        /// <summary>
        /// Setup time in minutes (optional).
        /// </summary>
        public int? SetupMinutes { get; set; }

        /// <summary>
        /// Optional setup description (e.g., "Warm-up procedure", "Safety check").
        /// </summary>
        public string? SetupDescription { get; set; }

        /// <summary>
        /// Operational capacity — containers handled per hour (optional).
        /// </summary>
        public float? ContainersPerHour { get; set; }

        /// <summary>
        /// Operational capacity — containers handled per trip (optional).
        /// </summary>
        public float? ContainersPerTrip { get; set; }

        /// <summary>
        /// Operational capacity — average speed (km/h) (optional).
        /// </summary>
        public float? AvgSpeedKmPerHour { get; set; }

        /// <summary>
        /// Unavailability start date/time (UTC) — optional.
        /// </summary>
        public DateTime? UnavailStartUtc { get; set; }

        /// <summary>
        /// Unavailability end date/time (UTC) — optional.
        /// </summary>
        public DateTime? UnavailEndUtc { get; set; }

        /// <summary>
        /// Optional reason for unavailability (e.g., "Maintenance", "Contract limit").
        /// </summary>
        public string? UnavailReason { get; set; }
    }
}
