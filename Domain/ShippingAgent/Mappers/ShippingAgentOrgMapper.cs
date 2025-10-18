using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.Vessels;

using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure.ShippingAgent;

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
                agentReps: org.AgentReps.Select(r => r.ToDto()).ToList()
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

           

            // Optionally add vessels if needed
            // dto.OwnedVessels?.ForEach(v => org.addVessel(v.ToDomain()));

            return org;
        }


        public static async Task<ShippingAgentOrg> ToDomainAsync(
            this ShippingAgentOrgDto dto,
            IShippingAgentOrgRepository orgRepository,
            bool updateFields = false)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var org = await orgRepository.GetByIdAsync(dto.TaxNumber);
            if (org is null)
                throw new InvalidOperationException($"Vessel '{dto.TaxNumber}' not found.");

            if (updateFields)
            {
               org.UpdateName(dto.Name);
               org.UpdateAddress(dto.Address);
            }
            return org;
        }
    
        public static async Task<List<ShippingAgentOrg>> ToDomainListAsync(
            this IEnumerable<ShippingAgentOrgDto> dtos,
            IShippingAgentOrgRepository orgRepository,
            bool updateFields = false)
        {
            var dtoList = dtos.ToList();
            var result = new List<ShippingAgentOrg>(dtoList.Count);

            foreach (var dto in dtoList)
            {
                var org = await dto.ToDomainAsync(orgRepository, updateFields);
                result.Add(org);
            }

            return result;
        }

        
      
    }
}