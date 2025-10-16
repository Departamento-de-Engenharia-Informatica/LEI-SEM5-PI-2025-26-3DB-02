using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.Vessels;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.Mappers
{
    public static class ShippingAgentOrgMapper
    {
        // Domain -> DTO
        public static ShippingAgentOrgDto ToDto(this ShippingAgentOrg org) =>
            new ShippingAgentOrgDto(
                taxNumber: org.Id,
                address: org.Address,
                name: org.Name,
                ownedVessels: org.Vessels.Select(v => v.ToDto()).ToList(),
                agentReps: org.ShippingAgentReps.Select(r => r.ToDto()).ToList()
            );

        public static List<ShippingAgentOrgDto> ToDtoList(this IEnumerable<ShippingAgentOrg> orgs) =>
            orgs.Select(o => o.ToDto()).ToList();

        // Creating DTO -> Domain
        public static ShippingAgentOrg FromCreatingDto(this CreateShippingAgentOrgDto dto)
        {
            var org = new ShippingAgentOrg(
                id: dto.TaxNumber,
                name: dto.Name,
                address: dto.Address
            );

            if (dto.AgentReps != null)
            {
                foreach (var repDto in dto.AgentReps)
                {
                    org.AddRepresentative(repDto); // assumes rep is already a domain entity
                }
            }

            // Optionally add vessels if needed
            // dto.OwnedVessels?.ForEach(v => org.addVessel(v.ToDomain()));

            return org;
        }
    }
}