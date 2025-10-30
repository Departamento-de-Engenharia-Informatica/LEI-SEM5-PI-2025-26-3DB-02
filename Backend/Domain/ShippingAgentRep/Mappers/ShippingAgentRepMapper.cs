using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.DTO;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Repository;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Mappers
{
    /// <summary>
    /// Provides mapping methods between <see cref="ShippingAgentRep"/> domain entities and DTOs.
    /// </summary>
    public static class ShippingAgentRepMapper
    {
        // ------------------------------------------------------------------------
        // 🔹 Domain → DTO
        // ------------------------------------------------------------------------
        public static ShippingAgentRepDto ToDto(this AggRoot.ShippingAgentRep rep) =>

            new ShippingAgentRepDto(
                citizenId: rep.Id.ToString(),
                name: rep.Name,
                nationality: rep.Nationality,
                org: rep.OrgTaxNumber,
                scalingRequest: rep.ScalingRequest.ToDto()
            );




        public static List<ShippingAgentRepDto> ToDtoList(this IEnumerable<AggRoot.ShippingAgentRep> reps)
            => reps.Select(r => r.ToDto()).ToList();

        // ------------------------------------------------------------------------
        // 🔹 DTO → Domain (Create)
        // ------------------------------------------------------------------------
        public static AggRoot.ShippingAgentRep FromCreatingDto(
            this CreateShippingAgentRepDto dto,
            TaxNumber org)
        {
            ArgumentNullException.ThrowIfNull(dto);
            ArgumentNullException.ThrowIfNull(org);
            

            return new AggRoot.ShippingAgentRep(
                id: new CitizenId(dto.CitizenId),
                name: dto.Name,
                nationality: dto.Nationality,
                scalingRequest: dto.ScalingRequest.ToDomain(),
                org: new TaxNumber(dto.Org)
            );
        }

        // ------------------------------------------------------------------------
        // 🔹 DTO → Domain (Update)
        // ------------------------------------------------------------------------
        public static async Task<AggRoot.ShippingAgentRep> ToDomainAsync(
            this ShippingAgentRepDto dto,
            IShippingAgentRepRepository repRepository,
            bool updateFields)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var rep = await repRepository.GetByIdAsync(new CitizenId(dto.CitizenId));
            if (rep is null)
                throw new InvalidOperationException($"Representative '{dto.CitizenId}' not found.");

            if (!updateFields) return rep;

            rep.UpdateName(dto.Name);
            rep.UpdateNationality(dto.Nationality);

            if (dto.ScalingRequest != null)
            {
                rep.UpdateScalingRequest(dto.ScalingRequest.ToDomain());
            }

            if (dto.Org != null)
            {
                rep.UpdateOrganization(dto.Org);
            }


            return rep;
        }

        public static async Task<List<AggRoot.ShippingAgentRep>> ToDomainListAsync(
            this IEnumerable<ShippingAgentRepDto> dtos,
            IShippingAgentRepRepository repRepository,
            bool updateFields)
        {
            var result = new List<AggRoot.ShippingAgentRep>();
            foreach (var dto in dtos)
            {
                var rep = await dto.ToDomainAsync(repRepository, updateFields);
                result.Add(rep);
            }

            return result;
        }

        // ------------------------------------------------------------------------
        // 🔹 ScalingRequest Mapping
        // ------------------------------------------------------------------------
        public static ScalingRequestDto ToDto(this ScalingRequest sr)
        {
            if (sr == null) return null!;
            return new ScalingRequestDto(
                id: sr.Id.ToString(),
                description: sr.Description,
                status: sr.Status
            );
        }

        public static ScalingRequest ToDomain(this ScalingRequestDto dto)
        {
            if (dto == null) return null!;
            return new ScalingRequest(
                id: new StringId<ScalingRequest>(dto.Id),
                description: dto.Description,
                status: dto.Status
            );
        }
    }
}
