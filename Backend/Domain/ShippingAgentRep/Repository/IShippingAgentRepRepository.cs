using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Repository
{
    public interface IShippingAgentRepRepository : IRepository<AggRoot.ShippingAgentRep, CitizenId>
    {
        Task<List<AggRoot.ShippingAgentRep>> GetAllAsync();
        Task<AggRoot.ShippingAgentRep?> GetByIdAsync(CitizenId id);
        Task<List<AggRoot.ShippingAgentRep>> GetByOrgAsync(TaxNumber orgTaxNumber);
        Task<List<AggRoot.ShippingAgentRep>> GetByNameAsync(string name);
        Task<AggRoot.ShippingAgentRep> AddAsync(AggRoot.ShippingAgentRep rep);
        void RemoveRep(AggRoot.ShippingAgentRep rep);
        Task<List<CitizenId>> GetIdsByOrganizationAsync(TaxNumber organizationTaxNumber);
    }
}