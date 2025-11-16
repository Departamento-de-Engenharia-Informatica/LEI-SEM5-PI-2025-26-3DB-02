using System.Text.Json.Serialization;

namespace APBA_PortManagementAPI.Backend.Domain.Resources.Dtos
{
    /// <summary>
    /// Read model returned by the API for a <c>Resource</c>.
    /// Includes core fields, optional operational data, an optional unavailability window,
    /// and the expanded list of assigned qualifications.
    /// </summary>
    public sealed class ResourceDto
    {
        /// <summary>Resource identifier (string form of the strongly-typed ID).</summary>
        public string Id { get; set; } = default!;

        /// <summary>Human-readable resource name (e.g., "STS Crane01").</summary>
        public string Name { get; set; } = default!;

        /// <summary>Active flag indicating whether the resource is enabled for use.</summary>
        public bool Active { get; set; }

        /// <summary>Resource type (enum as string, e.g., <c>"STS_Crane"</c>, <c>"Yard_Crane"</c>, <c>"Truck"</c>).</summary>
        public string ResourceType { get; set; } = default!;

        /// <summary>Availability state (enum as string: <c>"Active"</c>, <c>"Unavailable"</c>, or <c>"OutOfService"</c>).</summary>
        public string Availability { get; set; } = default!;

        /// <summary>Setup time in minutes (optional).</summary>
        public int?    SetupMinutes { get; set; }

        /// <summary>Short description of the setup activity (optional).</summary>
        public string? SetupDescription { get; set; }

        /// <summary>Operational throughput in containers per hour (optional).</summary>
        public float? ContainersPerHour  { get; set; }

        /// <summary>Containers per trip (optional, typically relevant for mobile equipment).</summary>
        public float? ContainersPerTrip  { get; set; }

        /// <summary>Average speed in km/h (optional, typically relevant for mobile equipment).</summary>
        public float? AvgSpeedKmPerHour  { get; set; }

        /// <summary>Unavailability window start (UTC) when the resource is not <c>Active</c> (optional).</summary>
        public DateTime? UnavailStartUtc { get; set; }

        /// <summary>Unavailability window end (UTC) when the resource is not <c>Active</c> (optional).</summary>
        public DateTime? UnavailEndUtc   { get; set; }

        /// <summary>Reason associated with the unavailability window (optional).</summary>
        public string?   UnavailReason   { get; set; }

        /// <summary>
        /// Expanded qualifications assigned to this resource (each entry contains <c>id</c> and <c>description</c>).
        /// Never <c>null</c>; an empty list indicates no qualifications.
        /// </summary>
        public List<SimpleQualificationDto> Qualifications { get; set; } = new();
        
        [JsonPropertyName("availabilityType")]
        public string AvailabilityType => Availability switch
        {
            "Active"       => "ACTIVE",
            "Unavailable"  => "INACTIVE",
            "OutOfService" => "MAINTENANCE",
            _              => "UNKNOWN"
        };

    }

    /// <summary>
    /// Minimal projection of a qualification within a <see cref="ResourceDto"/>.
    /// </summary>
    public sealed class SimpleQualificationDto
    {
        /// <summary>Qualification identifier (e.g., <c>"Q-RTG-OP"</c>).</summary>
        public string Id { get; set; } = default!;

        /// <summary>Human-readable qualification description (e.g., "RTG Crane Operator").</summary>
        public string Description { get; set; } = default!;
    }

}
