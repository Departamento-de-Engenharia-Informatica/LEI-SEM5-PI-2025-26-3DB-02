using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Repository;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Mappers
{
    public static class ShippingAgentOrgMapper
    {
        // Domain -> DTO
        public static ShippingAgentOrgDto ToDto(this ShippingAgentOrg org) =>
            new(
                taxNumber: org.Id,
                address: org.Address,
                name: org.Name
               
            );

        public static List<ShippingAgentOrgDto> ToDtoList(this IEnumerable<ShippingAgentOrg> orgs) =>
            orgs.Select(o => o.ToDto()).ToList();

        // Creating DTO -> Domain
        public static ShippingAgentOrg FromCreatingDto(this CreateShippingAgentOrgDto dto)
        {
            var orgName = new Name(dto.MainName, dto.AlternativeName);
            
            var org = new ShippingAgentOrg(
                id: new TaxNumber(dto.TaxNumber),
                name: orgName,
                address: dto.Address
            );

            return org;
        }
        
        public static async Task<ShippingAgentOrg> ToDomainAsync(
            this ShippingAgentOrgDto dto,
            IShippingAgentOrgRepository orgRepository,
            bool updateFields)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var org = await orgRepository.GetByIdAsync(dto.TaxNumber);
            if (org is null)
                throw new InvalidOperationException($"Org '{dto.TaxNumber}' not found.");

            if (!updateFields) return org;
            org.UpdateName(dto.Name);
            org.UpdateAddress(dto.Address);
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