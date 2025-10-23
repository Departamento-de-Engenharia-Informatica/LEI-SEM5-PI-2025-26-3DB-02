using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;       
using APBA_PortManagementAPI.Domain.ValueObjects; 
using APBA_PortManagementAPI.Domain.Enums;        

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Maps between <see cref="Resource"/> aggregates and DTOs (read & write models).
    /// Keeps enums as strings on the wire and parses them safely.
    /// </summary>
    public static class ResourceMapper
    {
       

        /// <summary>
        /// Converts a <see cref="Resource"/> aggregate to a flat <see cref="ResourceDto"/>.
        /// </summary>
        public static ResourceDto ToDto(this Resource r) => new ResourceDto
        {
            Id                = r.Id.AsString(),
            Name              = r.Name.AsString(),
            Active            = r.Active,
            Availability      = r.AvailabilityType.ToString(),  // "Active" / "Unavailable" / "OutOfService"
            ResourceType      = r.ResourceType.ToString(),      // e.g., "STS_CRANE"
            SetupMinutes      = r.Setup?.Minutes,
            SetupDescription  = r.Setup?.Description,
            ContainersPerHour  = r.Capacity?.ContainersPerHour,
            ContainersPerTrip  = r.Capacity?.ContainersPerTrip,
            AvgSpeedKmPerHour  = r.Capacity?.AvgSpeedKmPerHour,
            UnavailStartUtc    = r.Unavailability?.Start,
            UnavailEndUtc      = r.Unavailability?.End,
            UnavailReason      = r.Unavailability?.Reason
        };

        /// <summary>
        /// Converts a sequence of <see cref="Resource"/> aggregates to a list of <see cref="ResourceDto"/>.
        /// </summary>
        public static List<ResourceDto> ToDtoList(this IEnumerable<Resource> resources)
            => resources.Select(ToDto).ToList();
        

        /// <summary>
        /// Creates a new <see cref="Resource"/> aggregate from a <see cref="CreatingResourceDto"/>.
        /// Default values:
        /// - Availability: Active (if missing or unparsable)
        /// - Active: true (if missing)
        /// </summary>
        public static Resource FromCreatingDto(this CreatingResourceDto dto)
        {
            var id = string.IsNullOrWhiteSpace(dto.Id)
                ? Guid.NewGuid().ToString("N")
                : dto.Id.Trim();

            var name = new Name(dto.Name);

            var resourceType = ParseEnum(dto.ResourceType, ResourceType.Other);
            var availability = ParseEnum(dto.Availability, AvailabilityType.Active);

            var setup = (dto.SetupMinutes is null && string.IsNullOrWhiteSpace(dto.SetupDescription))
                ? null
                : new SetupTime(dto.SetupMinutes ?? 0, dto.SetupDescription);

            OperationalCapacity? cap =
                (dto.ContainersPerHour is null && dto.ContainersPerTrip is null && dto.AvgSpeedKmPerHour is null)
                    ? null
                    : new OperationalCapacity(dto.ContainersPerHour, dto.ContainersPerTrip, dto.AvgSpeedKmPerHour);

            UnavailabilityWindow? uw =
                (dto.UnavailStartUtc is null && dto.UnavailEndUtc is null && string.IsNullOrWhiteSpace(dto.UnavailReason))
                    ? null
                    : new UnavailabilityWindow(dto.UnavailStartUtc ?? DateTime.UtcNow,
                                               dto.UnavailEndUtc ?? DateTime.UtcNow.AddHours(1),
                                               dto.UnavailReason ?? "Unspecified");

            var res = new Resource(
                id: id,
                name: name,
                resourceType: resourceType,
                setup: setup,
                capacity: cap,
                availabilityType: availability,
                active: dto.Active ?? true
            );

            // Only apply unavailability if not Active
            if (availability != AvailabilityType.Active && uw is not null)
                res.PutUnavailability(uw);

            return res;
        }
        

        /// <summary>
        /// Applies changes from a <see cref="ResourceDto"/> to an existing <see cref="Resource"/> aggregate.
        /// Only non-null or non-empty fields are applied.
        /// </summary>
        public static void Update(this Resource r, ResourceDto dto)
        {
            // Name
            if (!string.IsNullOrWhiteSpace(dto.Name))
                r.UpdateName(new Name(dto.Name));

            // System-level flag (use domain methods if setter is private)
            if (dto.Active != r.Active)
            {
                if (dto.Active) r.Activate();
                else r.Deactivate();
            }

            // Resource type
            if (!string.IsNullOrWhiteSpace(dto.ResourceType))
                r.ChangeType(ParseEnum(dto.ResourceType, r.ResourceType));

            // Availability
            AvailabilityType effectiveAvailability = r.AvailabilityType;
            if (!string.IsNullOrWhiteSpace(dto.Availability))
            {
                effectiveAvailability = ParseEnum(dto.Availability, r.AvailabilityType);
                r.SetAvailability(effectiveAvailability);
            }

            // Setup
            var newSetup = (dto.SetupMinutes is null && string.IsNullOrWhiteSpace(dto.SetupDescription))
                ? null
                : new SetupTime(dto.SetupMinutes ?? 0, dto.SetupDescription);
            r.PutSetup(newSetup);

            // Capacity
            OperationalCapacity? newCap =
                (dto.ContainersPerHour is null && dto.ContainersPerTrip is null && dto.AvgSpeedKmPerHour is null)
                    ? null
                    : new OperationalCapacity(dto.ContainersPerHour, dto.ContainersPerTrip, dto.AvgSpeedKmPerHour);
            r.PutCapacity(newCap);

            // Unavailability
            if (effectiveAvailability == AvailabilityType.Active)
            {
                r.PutUnavailability(null);
            }
            else
            {
                var newUw = (dto.UnavailStartUtc is null && dto.UnavailEndUtc is null && string.IsNullOrWhiteSpace(dto.UnavailReason))
                    ? null
                    : new UnavailabilityWindow(dto.UnavailStartUtc ?? DateTime.UtcNow,
                                               dto.UnavailEndUtc ?? DateTime.UtcNow.AddHours(1),
                                               dto.UnavailReason ?? "Unspecified");

                r.PutUnavailability(newUw);
            }
        }
        

        /// <summary>
        /// Safely parses an enum (case-insensitive) with a fallback default value.
        /// </summary>
        private static TEnum ParseEnum<TEnum>(string? value, TEnum @default) where TEnum : struct, Enum
            => Enum.TryParse<TEnum>(value?.Trim(), ignoreCase: true, out var parsed) ? parsed : @default;

        /// <summary>
        /// Helper to build a strongly-typed <see cref="StringId{Resource}"/> from a string.
        /// </summary>
        public static StringId<Resource> ToResourceId(this string id) => new StringId<Resource>(id);
    }
}
