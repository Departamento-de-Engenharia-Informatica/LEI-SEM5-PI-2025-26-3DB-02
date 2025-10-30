using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent
{
    public interface IShippingAgentRepRepository : IRepository<ShippingAgentRep, CitizenId>
    {
        Task<List<ShippingAgentRep>> GetAllAsync();
        Task<ShippingAgentRep?> GetByIdAsync(CitizenId id);
        Task<List<ShippingAgentRep>> GetByOrgAsync(TaxNumber orgTaxNumber);
        Task<List<ShippingAgentRep>> GetByNameAsync(string name);
        Task<ShippingAgentRep> AddAsync(ShippingAgentRep rep);
        void RemoveRep(ShippingAgentRep rep);
        Task<List<CitizenId>> GetIdsByOrganizationAsync(TaxNumber organizationTaxNumber);
    }
}