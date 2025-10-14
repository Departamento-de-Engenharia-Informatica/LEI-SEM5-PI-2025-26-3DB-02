using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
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
                resources: [],         
                allowedVesselTypes: d.AllowedVesselTypes?
                                        .Select(vt => vt.ToDto())
                                        .ToList()
                                    ?? []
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
        public static async Task Update(this Dock d, DockDto dto, IVesselTypeRepository vesselTypeRepository)
        {
            d.UpdateName(dto.Name);
            d.UpdateDimensions(dto.LengthM, dto.DepthM, dto.MaxDraftM);
            d.UpdateLocation(dto.Location);
            d.SetAvailability(dto.Availability);
            
            if (dto.Availability == AvailabilityType.Active)
                d.SetUnavailabilityWindow(null);
            else if (dto.Unavailability is not null)
                d.SetUnavailabilityWindow(dto.Unavailability.ToValueObject());

            // var newResources = (dto.Resources ?? [])
            // .ToDomainListAsync(resourceRepository, updateFields: false);
            // d.ReplaceResources(newResources);
            
            var newVesselTypes = await (dto.AllowedVesselTypes ?? [])
                .ToDomainListAsync(vesselTypeRepository, updateFields: false);
            d.ReplaceAllowedVesselTypes(newVesselTypes);
        }

        /// <summary>
        /// Converts an UnavailabilityWindow to a DTO or returns null if it doesn't exist.
        /// </summary>
        private static UnavailabilityWindowDto? ToDtoOrNull(this UnavailabilityWindow? uw) =>
            uw is null ? null : new UnavailabilityWindowDto(uw.Start, uw.End, uw.Reason, uw.Kind);
    }
}