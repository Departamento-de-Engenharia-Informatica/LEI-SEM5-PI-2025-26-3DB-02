using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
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
                resources: d.Resources?
                               .Select(r => r.ToDto())
                               .ToList()
                           ?? [],         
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
        public static async Task Update(this Dock d, DockDto dto, IVesselTypeRepository vesselTypeRepository, 
            IResourceRepository resourceRepository)
        {
            d.UpdateName(dto.Name);
            d.UpdateDimensions(dto.LengthM, dto.DepthM, dto.MaxDraftM);
            d.UpdateLocation(dto.Location);
            d.SetAvailability(dto.Availability);
            
            if (dto.Availability == AvailabilityType.Active)
                d.SetUnavailabilityWindow(null);
            else if (dto.Unavailability is not null)
                d.SetUnavailabilityWindow(dto.Unavailability.ToValueObject());

            var newResources = await (dto.Resources ?? [])
                .ToDomainListAsync(resourceRepository, updateFields: false);
            d.ReplaceResources(newResources);
            
            var newVesselTypes = await (dto.AllowedVesselTypes ?? [])
                .ToDomainListAsync(vesselTypeRepository, updateFields: false);
            d.ReplaceAllowedVesselTypes(newVesselTypes);
        }

        /// <summary>
        /// Converts an UnavailabilityWindow to a DTO or returns null if it doesn't exist.
        /// </summary>
        private static UnavailabilityWindowDto? ToDtoOrNull(this UnavailabilityWindow? uw) =>
            uw is null ? null : new UnavailabilityWindowDto(uw.Start, uw.End, uw.Reason, uw.Kind);
        
        /// <summary>
        /// Converts an existing DTO to a Dock entity.
        /// </summary>
        public static async Task<Dock> ToDomainAsync(this DockDto dto, IVesselTypeRepository vesselTypeRepository, 
            IResourceRepository resourceRepository)
        {
            // Validate dto
            ArgumentNullException.ThrowIfNull(dto);

            // Create the Dock domain object
            var dock = new Dock(
                new StringId<Dock>(dto.Id),
                dto.Name,
                dto.LengthM,
                dto.DepthM,
                dto.MaxDraftM,
                dto.Location,
                dto.Availability
            );

            // Set the Unavailability window based on the Availability type
            if (dto.Availability == AvailabilityType.Active)
                dock.SetUnavailabilityWindow(null);
            else if (dto.Unavailability is not null)
                dock.SetUnavailabilityWindow(dto.Unavailability.ToValueObject());

            // Resolve the AllowedVesselTypes asynchronously
            var newVesselTypes = await (dto.AllowedVesselTypes)
                .ToDomainListAsync(vesselTypeRepository, updateFields: false);
            dock.ReplaceAllowedVesselTypes(newVesselTypes);
            
            var newResources = await (dto.Resources)
               .ToDomainListAsync(resourceRepository, updateFields: false);
             dock.ReplaceResources(newResources);

            return dock;
        }
    }
}