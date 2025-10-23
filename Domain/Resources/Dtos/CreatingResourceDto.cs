using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace APBA_PortManagementAPI.Domain.Resources.Dtos
{
    /// <summary>
    /// POST payload to create a Resource.
    /// Supports attaching qualifications only via "qualifications": an array of objects
    /// with at least an "id" property and an optional "description".
    /// Example:
    ///   "qualifications": [
    ///     { "id": "Q-RTG-OP", "description": "RTG Crane Operator" }
    ///   ]
    ///
    /// Note: we keep this as JsonElement[] to avoid introducing new DTO types, while still
    /// accepting the exact payload you already send from Swagger/cURL.
    /// </summary>
    public sealed class CreatingResourceDto
    {
        public string? Id { get; set; }
        public string Name { get; set; } = default!;
        public bool Active { get; set; } = true;

        /// <summary>Enum name, e.g., "STS_Crane", "Yard_Crane".</summary>
        public string ResourceType { get; set; } = default!;

        /// <summary>Enum name, e.g., "Active", "Unavailable", "OutOfService".</summary>
        public string? Availability { get; set; }

        public int?    SetupMinutes { get; set; }
        public string? SetupDescription { get; set; }

        public float?  ContainersPerHour { get; set; }
        public float?  ContainersPerTrip { get; set; }
        public float?  AvgSpeedKmPerHour { get; set; }

        public DateTime? UnavailStartUtc { get; set; }
        public DateTime? UnavailEndUtc   { get; set; }
        public string?   UnavailReason   { get; set; }

        /// <summary>
        /// Array of qualification objects (id + optional description).
        /// Example JSON:
        ///   "qualifications": [{ "id": "Q-RTG-OP", "description": "RTG Crane Operator" }]
        /// </summary>
        [JsonPropertyName("qualifications")]
        public List<JsonElement>? Qualifications { get; set; }
    }
}