using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Docks
{
    /// <summary>
    /// Maps between Dock domain objects and DTOs.
    /// </summary>
    public static class DockMapper
    {
        // Domain -> DTO

        /// <summary>
        /// Converts a Dock to a DockDto.
        /// </summary>
        public static DockDto ToDto(this Dock d) =>
            new(
                id: d.Id.AsString(),
                name: d.Name,
                lengthM: d.LengthM,
                depthM: d.DepthM,
                maxDraftM: d.MaxDraftM,
                location: d.Location,
                availability: d.Availability,
                unavailability: d.UnavailabilityWindow.ToDtoOrNull(),
                resources: new List<ResourceDto>(),         
                allowedVesselTypes: new List<VesselTypeDto>()
            );

        /// <summary>
        /// Converts a list of Dock to a list of DockDto.
        /// </summary>
        public static List<DockDto> ToDtoList(this IEnumerable<Dock> docks) =>
            docks.Select(ToDto).ToList();

        // DTO -> Domain (creating)

        /// <summary>
        /// Creates a Dock from a CreatingDockDto.
        /// </summary>
        public static Dock FromCreatingDto(this CreatingDockDto dto)
        {
            var dock = new Dock(
                id: new StringId<Dock>(dto.Id),
                name: dto.Name,
                lengthM: dto.LengthM,
                depthM: dto.DepthM,
                maxDraftM: dto.MaxDraftM,
                location: dto.Location,
                availability: dto.Availability
            );

            if (dto.Unavailability is not null)
                dock.SetUnavailabilityWindow(dto.Unavailability.ToValueObject());

            return dock;
        }

        /// <summary>
        /// Applies DTO changes to an existing Dock entity.
        /// </summary>
        public static void Update(this Dock d, DockDto dto)
        {
            d.UpdateName(dto.Name);
            d.UpdateDimensions(dto.LengthM, dto.DepthM, dto.MaxDraftM);
            d.UpdateLocation(dto.Location);

            if (dto.Availability == AvailabilityType.Active)
                d.SetUnavailabilityWindow(null);
            else if (dto.Unavailability is not null)
                d.SetUnavailabilityWindow(dto.Unavailability.ToValueObject());
        }

        /// <summary>
        /// Converts an UnavailabilityWindow to a DTO or returns null if it doesn't exist.
        /// </summary>
        public static UnavailabilityWindowDto? ToDtoOrNull(this UnavailabilityWindow? uw) =>
            uw is null ? null : new UnavailabilityWindowDto(uw.Start, uw.End, uw.Reason, uw.Kind);
    }
}