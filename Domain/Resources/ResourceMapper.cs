using System;
using System.Collections.Generic;
using System.Linq;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Mapper between the <see cref="Resource"/> aggregate and its DTOs.
    /// </summary>
    public static class ResourceMapper
    {
        /// <summary>
        /// Aggregate → DTO (includes expanded Qualifications).
        /// </summary>
        public static ResourceDto ToDto(this Resource r)
        {
            var dto = new ResourceDto
            {
                Id               = r.Id.AsString(),
                Name             = r.Name.AsString(),
                Active           = r.Active,
                Availability     = r.AvailabilityType.ToString(),
                ResourceType     = r.ResourceType.ToString(),

                SetupMinutes     = r.Setup?.Minutes,
                SetupDescription = r.Setup?.Description,

                ContainersPerHour = r.Capacity?.ContainersPerHour,
                ContainersPerTrip = r.Capacity?.ContainersPerTrip,
                AvgSpeedKmPerHour = r.Capacity?.AvgSpeedKmPerHour,

                UnavailStartUtc  = r.Unavailability?.Start,
                UnavailEndUtc    = r.Unavailability?.End,
                UnavailReason    = r.Unavailability?.Reason,

                Qualifications   = new List<SimpleQualificationDto>()
            };

            if (r.Qualifications is { Count: > 0 })
            {
                dto.Qualifications = r.Qualifications
                    .Select(q => new SimpleQualificationDto
                    {
                        Id = q.Id.AsString(),
                        Description = q.Description
                    })
                    .ToList();
            }

            return dto;
        }

        /// <summary>
        /// Aggregate* → list of DTOs.
        /// </summary>
        public static List<ResourceDto> ToDtoList(this IEnumerable<Resource> resources)
            => resources.Select(ToDto).ToList();

        /// <summary>
        /// Creating DTO → aggregate (does not attach qualifications).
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

            // Uses overload (DateTime, DateTime, string)
            UnavailabilityWindow? uw =
                (dto.UnavailStartUtc is null && dto.UnavailEndUtc is null && string.IsNullOrWhiteSpace(dto.UnavailReason))
                    ? null
                    : new UnavailabilityWindow(
                        dto.UnavailStartUtc ?? DateTime.UtcNow,
                        dto.UnavailEndUtc   ?? DateTime.UtcNow.AddHours(1),
                        dto.UnavailReason   ?? "Unspecified");

            var res = new Resource(
                id: id,
                name: name,
                resourceType: resourceType,
                setup: setup,
                capacity: cap,
                availabilityType: availability,
                active: dto.Active // dto.Active is a non-nullable bool
            );

            if (availability != AvailabilityType.Active && uw is not null)
                res.PutUnavailability(uw);

            return res;
        }

        /// <summary>
        /// Applies partial DTO changes to the aggregate.
        /// </summary>
        public static void Update(this Resource r, ResourceDto dto)
        {
            if (!string.IsNullOrWhiteSpace(dto.Name))
                r.UpdateName(new Name(dto.Name));

            if (dto.Active != r.Active)
            {
                if (dto.Active) r.Activate();
                else r.Deactivate();
            }

            if (!string.IsNullOrWhiteSpace(dto.ResourceType))
                r.ChangeType(ParseEnum(dto.ResourceType, r.ResourceType));

            var effectiveAvailability = r.AvailabilityType;
            if (!string.IsNullOrWhiteSpace(dto.Availability))
            {
                effectiveAvailability = ParseEnum(dto.Availability, r.AvailabilityType);
                r.SetAvailability(effectiveAvailability);
            }

            var newSetup = (dto.SetupMinutes is null && string.IsNullOrWhiteSpace(dto.SetupDescription))
                ? null
                : new SetupTime(dto.SetupMinutes ?? 0, dto.SetupDescription);
            r.PutSetup(newSetup);

            OperationalCapacity? newCap =
                (dto.ContainersPerHour is null && dto.ContainersPerTrip is null && dto.AvgSpeedKmPerHour is null)
                    ? null
                    : new OperationalCapacity(dto.ContainersPerHour, dto.ContainersPerTrip, dto.AvgSpeedKmPerHour);
            r.PutCapacity(newCap);

            if (effectiveAvailability == AvailabilityType.Active)
            {
                r.PutUnavailability(null);
            }
            else
            {
                var newUw = (dto.UnavailStartUtc is null && dto.UnavailEndUtc is null && string.IsNullOrWhiteSpace(dto.UnavailReason))
                    ? null
                    : new UnavailabilityWindow(
                        dto.UnavailStartUtc ?? DateTime.UtcNow,
                        dto.UnavailEndUtc   ?? DateTime.UtcNow.AddHours(1),
                        dto.UnavailReason   ?? "Unspecified");

                r.PutUnavailability(newUw);
            }
        }

        private static TEnum ParseEnum<TEnum>(string? value, TEnum @default) where TEnum : struct, Enum
            => Enum.TryParse<TEnum>(value?.Trim(), ignoreCase: true, out var parsed) ? parsed : @default;

        public static StringId<Resource> ToResourceId(this string id) => new StringId<Resource>(id);
                
        /// <summary>
        /// Resolves a list of Resource entities from a list of DTOs (distinct by ID).
        /// Optionally updates fields in each resolved entity.
        /// Throws if any ID is missing.
        /// </summary>
        public static async Task<List<Resource>> ToDomainListAsync(
            this IEnumerable<ResourceDto> dtos,
            IResourceRepository repository,
            bool updateFields = false)
        {
            var resourceDtos = dtos.ToList();
            var ids = resourceDtos
                .Where(d => !string.IsNullOrWhiteSpace(d.Id))
                .Select(d => d.Id)
                .Distinct()
                .ToList();

            var result = new List<Resource>(ids.Count);
            foreach (var id in ids)
            {
                var resource = await repository.GetByIdAsync(new StringId<Resource>(id));
                if (resource is null)
                    throw new InvalidOperationException($"Resource '{id}' not found.");

                if (updateFields)
                {
                    var dto = resourceDtos.First(d => d.Id == id);
                    resource.Update(dto);
                }

                result.Add(resource);
            }

            return result;
        }
    }
}
