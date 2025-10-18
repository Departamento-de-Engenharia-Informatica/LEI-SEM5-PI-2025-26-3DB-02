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
            if (rep == null) throw new ArgumentNullException(nameof(rep));

            return new ShippingAgentRepDto(
                citizenId: rep.Id,
                name: rep.Name,
                nationality: rep.Nationality,
                org: rep.Org.ToDto(),
                scalingRequest: rep.ScalingRequest?.ToDto()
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
                id: dto.CitizenId,
                name: dto.Name,
                nationality: dto.Nationality,
                org: org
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

            var rep = await repRepository.GetByIdAsync(dto.CitizenId);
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

                if (dto.Org.TaxNumber != null && !dto.Org.TaxNumber.Equals(rep.Org.Id))
                {
                    var org = await orgRepository.GetByIdAsync(dto.Org.TaxNumber);
                    if (org is null)
                        throw new InvalidOperationException($"Organization '{dto.Org.TaxNumber}' not found.");
                    rep.Org.AgentReps.Remove(rep);
                    rep.GetType().GetProperty(nameof(rep.Org))!
                        .SetValue(rep, org);
                    rep.Org.AgentReps.Add(rep);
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
                id: sr.Id,
                description: sr.Description,
                status: sr.Status
            );
        }

        public static ScalingRequest ToDomain(this ScalingRequestDto dto)
        {
            if (dto == null) return null!;
            return new ScalingRequest(
                id: dto.Id,
                description: dto.Description,
                status: dto.Status
            );
        }
    }
}
