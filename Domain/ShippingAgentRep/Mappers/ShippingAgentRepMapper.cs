using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.Mappers
{
    /// <summary>
    /// Provides mapping methods between <see cref="ShippingAgentRep"/> domain entities and DTOs.
    /// </summary>
    public static class ShippingAgentRepMapper
    {
        // ------------------------------------------------------------------------
        // 🔹 Domain → DTO
        // ------------------------------------------------------------------------
        public static ShippingAgentRepDto ToDto(this ShippingAgentRep rep)
        {
            ArgumentNullException.ThrowIfNull(rep);

            return new ShippingAgentRepDto(
                citizenId: rep.Id.ToString(),
                name: rep.Name,
                nationality: rep.Nationality,
                org: rep.OrgTaxNumber,
                scalingRequest: rep.ScalingRequest.ToDto()
            );
        }

        public static List<ShippingAgentRepDto> ToDtoList(this IEnumerable<ShippingAgentRep> reps)
            => reps.Select(r => r.ToDto()).ToList();

        // ------------------------------------------------------------------------
        // 🔹 DTO → Domain (Create)
        // ------------------------------------------------------------------------
        public static ShippingAgentRep FromCreatingDto(
            this CreateShippingAgentRepDto dto,
            ShippingAgentOrg org)
        {
            ArgumentNullException.ThrowIfNull(dto);
            ArgumentNullException.ThrowIfNull(org);

            return new ShippingAgentRep(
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
        public static async Task<ShippingAgentRep> ToDomainAsync(
            this ShippingAgentRepDto dto,
            IShippingAgentRepRepository repRepository,
            IShippingAgentOrgRepository orgRepository,
            bool updateFields = false)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var rep = await repRepository.GetByIdAsync(new CitizenId(dto.CitizenId));
            if (rep is null)
                throw new InvalidOperationException($"Representative '{dto.CitizenId}' not found.");

            if (updateFields)
            {
                // Update only mutable properties
                if (dto.Name != null && !dto.Name.Equals(rep.Name))
                    rep.GetType().GetProperty(nameof(rep.Name))!
                        .SetValue(rep, dto.Name);

                if (!string.IsNullOrWhiteSpace(dto.Nationality) && dto.Nationality != rep.Nationality)
                    rep.GetType().GetProperty(nameof(rep.Nationality))!
                        .SetValue(rep, dto.Nationality);

                if (dto.Org != null && !dto.Org.Equals(rep.OrgTaxNumber))
                {
                    var org = await orgRepository.GetByIdAsync(dto.Org);
                    if (org is null)
                        throw new InvalidOperationException($"Organization '{dto.Org}' not found.");
                   
                    rep.GetType().GetProperty(nameof(rep.OrgTaxNumber))!
                        .SetValue(rep, org);
                  
                }

                if (dto.ScalingRequest != null)
                {
                    rep.GetType().GetProperty(nameof(rep.ScalingRequest))!
                        .SetValue(rep, dto.ScalingRequest.ToDomain());
                }
            }

            return rep;
        }

        public static async Task<List<ShippingAgentRep>> ToDomainListAsync(
            this IEnumerable<ShippingAgentRepDto> dtos,
            IShippingAgentRepRepository repRepository,
            IShippingAgentOrgRepository orgRepository,
            bool updateFields = false)
        {
            var result = new List<ShippingAgentRep>();
            foreach (var dto in dtos)
            {
                var rep = await dto.ToDomainAsync(repRepository, orgRepository, updateFields);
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
