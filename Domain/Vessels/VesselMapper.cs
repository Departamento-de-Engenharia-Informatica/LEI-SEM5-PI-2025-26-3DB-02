using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Maps between Vessel domain objects and their DTOs.
    /// </summary>
    public static class VesselMapper
    {
        // ------------------ Domain -> DTO ------------------

        public static VesselDto ToDto(this Vessel v) =>
            new(v.Id, v.Name, v.Description, v.VesselType, v.Priority, v.Operator, v.Owner);

        public static List<VesselDto> ToDtoList(this IEnumerable<Vessel> list) =>
            list.Select(ToDto).ToList();


        // ------------------ DTO -> Domain (creating) ------------------

        public static async Task<Vessel> FromCreatingDtoAsync(
            this CreatingVesselDto dto,
            IVesselTypeRepository vesselTypeRepository,
            IShippingAgentOrgRepository shippingAgentOrgRepository)
        {
            ArgumentNullException.ThrowIfNull(dto);
            ArgumentNullException.ThrowIfNull(vesselTypeRepository);

            var vesselTypeId = dto.VesselType.Id;
            var vesselType = await vesselTypeRepository.GetByIdAsync(vesselTypeId);
            if (vesselType is null)
                throw new InvalidOperationException($"VesselType '{vesselTypeId}' not found.");
            
            var shippingAgentOrgID = dto.Owner.Id;
            var shippingAgentOrg = await shippingAgentOrgRepository.GetByIdAsync(shippingAgentOrgID);
            if (shippingAgentOrg is null)
                throw new InvalidOperationException($"ShippingAgentOrg '{shippingAgentOrgID}' not found.");

            return new Vessel(dto.Id, dto.Name, dto.Description, vesselType, (VesselPriority)dto.Priority, dto.Operator, shippingAgentOrg);
        }

        // ------------------ DTO -> Domain (resolving existing) ------------------

        public static async Task<Vessel> ToDomainAsync(
            this VesselDto dto,
            IVesselRepository vesselRepository)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var vessel = await vesselRepository.GetByIdAsync(dto.Id);
            if (vessel is null)
                throw new InvalidOperationException($"Vessel '{dto.Id}' not found.");

            return vessel; // Only fetching, no updates
        }

        public static async Task<List<Vessel>> ToDomainListAsync(
            this IEnumerable<VesselDto> dtos,
            IVesselRepository vesselRepository)
        {
            ArgumentNullException.ThrowIfNull(dtos);

            var result = new List<Vessel>();
            foreach (var dto in dtos)
            {
                var vessel = await dto.ToDomainAsync(vesselRepository);
                result.Add(vessel);
            }

            return result;
        }


        // ------------------ Updating existing domain ------------------

        public static async Task UpdateAsync(
            this Vessel vessel,
            VesselDto dto,
            IVesselTypeRepository vesselTypeRepository)
        {
            ArgumentNullException.ThrowIfNull(vessel);
            ArgumentNullException.ThrowIfNull(dto);
            ArgumentNullException.ThrowIfNull(vesselTypeRepository);

            // Update simple properties
            vessel.ChangeName(dto.Name);
            vessel.ChangeDescription(dto.Description);

            // Resolve VesselType first
            if (dto.VesselType != null)
            {
                var vesselType = await vesselTypeRepository.GetByIdAsync(dto.VesselType.Id);
                if (vesselType == null)
                    throw new InvalidOperationException($"VesselType '{dto.VesselType.Id}' not found.");

                vessel.ChangeVesselType(vesselType);
            }

            // Update remaining properties
            if (dto.Priority != null)
                vessel.ChangePriority(dto.Priority);

            if (dto.Operator != null)
                vessel.ChangeOperator(dto.Operator);
        }
    }
}
