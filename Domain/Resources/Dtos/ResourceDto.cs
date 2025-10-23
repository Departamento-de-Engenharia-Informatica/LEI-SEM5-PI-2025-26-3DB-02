using System;

namespace APBA_PortManagementAPI.Domain.Resources.Dtos
{
    /// <summary>
    /// Read-model for Resource returned by the API.
    /// Includes the expanded qualifications (id + description).
    /// </summary>
    public sealed class ResourceDto
    {
        public string Id { get; set; } = default!;
        public string Name { get; set; } = default!;
        public bool Active { get; set; }

        /// <summary>Enum-as-string (e.g., "STS_Crane").</summary>
        public string ResourceType { get; set; } = default!;

        /// <summary>Enum-as-string ("Active" | "Unavailable" | "OutOfService").</summary>
        public string Availability { get; set; } = default!;

        public int?    SetupMinutes { get; set; }
        public string? SetupDescription { get; set; }

        public float? ContainersPerHour  { get; set; }
        public float? ContainersPerTrip  { get; set; }
        public float? AvgSpeedKmPerHour  { get; set; }

        public DateTime? UnavailStartUtc { get; set; }
        public DateTime? UnavailEndUtc   { get; set; }
        public string?   UnavailReason   { get; set; }

        /// <summary>
        /// Expanded qualifications (id + description).
        /// Always non-null (empty list if none).
        /// </summary>
        public List<SimpleQualificationDto> Qualifications { get; set; } = new();
    }

    /// <summary>Small projection for a Qualification inside a Resource.</summary>
    public sealed class SimpleQualificationDto
    {
        public string Id { get; set; } = default!;
        public string Description { get; set; } = default!;
    }
}