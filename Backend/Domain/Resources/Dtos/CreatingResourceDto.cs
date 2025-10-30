using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace APBA_PortManagementAPI.Domain.Resources.Dtos
{
    /// <summary>
    /// Write model used to create a new <c>Resource</c> (POST).
    /// </summary>
    /// <remarks>
    /// Qualifications can be attached via the <c>qualifications</c> array containing objects with
    /// at least an <c>id</c> (and an optional <c>description</c>), for example:
    /// <code>
    /// "qualifications": [
    ///   { "id": "Q-RTG-OP", "description": "RTG Crane Operator" }
    /// ]
    /// </code>
    /// Kept as <see cref="JsonElement"/> to accept the exact payload sent from Swagger/cURL without introducing an extra DTO.
    /// </remarks>
    public sealed class CreatingResourceDto
    {
        /// <summary>Resource identifier (optional). When omitted, the system may generate one.</summary>
        public string? Id { get; set; }

        /// <summary>Human-readable resource name (e.g., "STS Crane01").</summary>
        public string Name { get; set; } = default!;

        /// <summary>Active flag (defaults to <c>true</c>).</summary>
        public bool Active { get; set; } = true;

        /// <summary>Resource type enum name (e.g., <c>"STS_Crane"</c>, <c>"Yard_Crane"</c>, <c>"Truck"</c>).</summary>
        public string ResourceType { get; set; } = default!;

        /// <summary>Availability enum name (e.g., <c>"Active"</c>, <c>"Unavailable"</c>, <c>"OutOfService"</c>).</summary>
        public string? Availability { get; set; }

        /// <summary>Setup time in minutes (optional).</summary>
        public int?    SetupMinutes { get; set; }

        /// <summary>Short description of the setup activity (optional).</summary>
        public string? SetupDescription { get; set; }

        /// <summary>Operational throughput in containers per hour (optional).</summary>
        public float?  ContainersPerHour { get; set; }

        /// <summary>Containers per trip (optional, relevant for mobile equipment).</summary>
        public float?  ContainersPerTrip { get; set; }

        /// <summary>Average speed in km/h (optional, relevant for mobile equipment).</summary>
        public float?  AvgSpeedKmPerHour { get; set; }

        /// <summary>Unavailability start (UTC) when <see cref="Availability"/> is not <c>Active</c>.</summary>
        public DateTime? UnavailStartUtc { get; set; }

        /// <summary>Unavailability end (UTC) when <see cref="Availability"/> is not <c>Active</c>.</summary>
        public DateTime? UnavailEndUtc   { get; set; }

        /// <summary>Reason for the unavailability window (optional).</summary>
        public string?   UnavailReason   { get; set; }

        /// <summary>
        /// Array of qualification objects (<c>id</c> + optional <c>description</c>).
        /// Example:
        /// <code>
        /// "qualifications": [{ "id": "Q-RTG-OP", "description": "RTG Crane Operator" }]
        /// </code>
        /// </summary>
        [JsonPropertyName("qualifications")]
        public List<JsonElement>? Qualifications { get; set; }
    }
}
