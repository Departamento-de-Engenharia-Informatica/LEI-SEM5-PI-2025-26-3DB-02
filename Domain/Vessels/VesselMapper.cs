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
        /// Converts a Vessel to a VesselDto.
        /// </summary>
        public static VesselDto ToDto(this Vessel v) =>
            new(v.Id, v.Name, v.Description, v.VesselType);

        /// <summary>
        /// Converts a list of Vessels to a list of VesselDto.
        /// </summary>
        public static List<VesselDto> ToDtoList(this IEnumerable<Vessel> list) =>
            list.Select(ToDto).ToList();

        // ------------------ DTO -> Domain ------------------

        /// <summary>
        /// Creates a Vessel from a DTO and resolves its VesselType via repository.
        /// </summary>
        public static async Task<Vessel> ToDomainAsync(
            this VesselDto dto,
            IVesselTypeRepository vesselTypeRepository)
        {
            ArgumentNullException.ThrowIfNull(dto);

            // Resolve VesselType
            var vesselType = await vesselTypeRepository.GetByIdAsync(dto.VesselType.Id);
            if (vesselType == null)
                throw new InvalidOperationException($"VesselType '{dto.VesselType.Id}' not found.");

            return new Vessel(dto.Id, dto.Name, dto.Description, vesselType);
        }

        /// <summary>
        /// Resolves a list of Vessels from a list of DTOs (distinct by Id).
        /// </summary>
        public static async Task<List<Vessel>> ToDomainListAsync(
            this IEnumerable<VesselDto> dtos,
            IVesselTypeRepository vesselTypeRepository)
        {
            var vesselDtos = dtos.ToList();
            var result = new List<Vessel>(vesselDtos.Count);

            foreach (var dto in vesselDtos)
            {
                var vessel = await dto.ToDomainAsync(vesselTypeRepository);
                result.Add(vessel);
            }

            return result;
        }

        // ------------------ Updating existing domain ------------------

        /// <summary>
        /// Updates a Vessel using data from a VesselDto.
        /// Does not change the Id.
        /// </summary>
        public static void Update(this Vessel vessel, VesselDto dto)
        {
            if (vessel == null) throw new ArgumentNullException(nameof(vessel));
            if (dto == null) throw new ArgumentNullException(nameof(dto));

            vessel.ChangeName(dto.Name);
            vessel.ChangeDescription(dto.Description);

            if (dto.VesselType != null)
            {
                vessel.ChangeVesselType(dto.VesselType);
            }
        }
    }
}
