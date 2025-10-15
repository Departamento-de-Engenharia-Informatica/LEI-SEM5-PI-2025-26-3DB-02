using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Maps between Vessel domain objects and their DTOs.
    /// </summary>
    public static class VesselMapper
    {
        // ------------------ Domain -> DTO ------------------

        /// <summary>
        /// Converts a Vessel domain object to its DTO representation.
        /// </summary>
        public static VesselDto ToDto(this Vessel v) =>
            new(v.Id, v.Name, v.Description, v.VesselType);

        /// <summary>
        /// Converts a collection of Vessels to a list of VesselDto.
        /// </summary>
        public static List<VesselDto> ToDtoList(this IEnumerable<Vessel> list) =>
            list.Select(ToDto).ToList();


        // ------------------ DTO -> Domain (creating) ------------------

        /// <summary>
        /// Creates a Vessel entity from a CreatingVesselDto, resolving the VesselType from repository.
        /// </summary>
        public static async Task<Vessel> FromCreatingDtoAsync(
            this CreatingVesselDto dto,
            IVesselTypeRepository vesselTypeRepository)
        {
            ArgumentNullException.ThrowIfNull(dto);

            // Resolve VesselType (throws if not found)
            var vesselTypeId = dto.VesselType.Id;
            var vesselType = await vesselTypeRepository.GetByIdAsync(vesselTypeId);
            if (vesselType is null)
                throw new InvalidOperationException($"VesselType '{vesselTypeId}' not found.");

            return new Vessel(dto.Id, dto.Name, dto.Description, vesselType);
        }
    
        /// <summary>
        /// Creates a Vessel directly from a CreatingVesselDto and VesselType domain object.
        /// Useful when the VesselType has already been resolved.
        /// </summary>
        public static Vessel FromCreatingDto(this CreatingVesselDto dto, VesselType vesselType)
        {
            ArgumentNullException.ThrowIfNull(dto);
            ArgumentNullException.ThrowIfNull(vesselType);

            return new Vessel(dto.Id, dto.Name, dto.Description, vesselType);
        }

        // ------------------ DTO -> Domain (resolving existing) ------------------

        /// <summary>
        /// Converts a VesselDto to its corresponding domain Vessel entity.
        /// Optionally updates its data fields from the DTO.
        /// </summary>
        public static async Task<Vessel> ToDomainAsync(
            this VesselDto dto,
            IVesselRepository vesselRepository,
            IVesselTypeRepository vesselTypeRepository,
            bool updateFields = false)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var vessel = await vesselRepository.GetByIdWithTypeAsync(dto.Id);
            if (vessel is null)
                throw new InvalidOperationException($"Vessel '{dto.Id}' not found.");

            if (updateFields)
            {
                // Resolve type (throws if not found)
                var vesselType = await vesselTypeRepository.GetByIdAsync(dto.VesselType.Id);
                if (vesselType is null)
                    throw new InvalidOperationException($"VesselType '{dto.VesselType.Id}' not found.");

                vessel.ChangeName(dto.Name);
                vessel.ChangeDescription(dto.Description);
                vessel.ChangeVesselType(vesselType);
            }

            return vessel;
        }

        /// <summary>
        /// Resolves a list of Vessel entities from a list of DTOs.
        /// Optionally updates each vessel’s data from its DTO.
        /// </summary>
        public static async Task<List<Vessel>> ToDomainListAsync(
            this IEnumerable<VesselDto> dtos,
            IVesselRepository vesselRepository,
            IVesselTypeRepository vesselTypeRepository,
            bool updateFields = false)
        {
            var dtoList = dtos.ToList();
            var result = new List<Vessel>(dtoList.Count);

            foreach (var dto in dtoList)
            {
                var vessel = await dto.ToDomainAsync(vesselRepository, vesselTypeRepository, updateFields);
                result.Add(vessel);
            }

            return result;
        }


        // ------------------ Updating existing domain ------------------

        /// <summary>
        /// Updates a Vessel using data from a VesselDto.
        /// Does not alter its identifier.
        /// </summary>
        public static void Update(this Vessel vessel, VesselDto dto)
        {
            ArgumentNullException.ThrowIfNull(vessel);
            ArgumentNullException.ThrowIfNull(dto);

            vessel.ChangeName(dto.Name);
            vessel.ChangeDescription(dto.Description);

            if (dto.VesselType != null)
            {
                vessel.ChangeVesselType(dto.VesselType);
            }
        }
    }
}
