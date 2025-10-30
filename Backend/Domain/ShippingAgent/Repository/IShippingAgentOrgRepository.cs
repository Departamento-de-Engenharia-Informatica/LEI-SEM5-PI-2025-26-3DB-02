using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Repository

{
    public interface IShippingAgentOrgRepository : IRepository<ShippingAgentOrg, TaxNumber>
    {
        /// <summary>
        /// Retrieves all docks asynchronously.
        /// </summary>
        new Task<List<ShippingAgentOrg>> GetAllAsync();

        /// <summary>
        /// Retrieves a dock by its strongly-typed ID.
        /// </summary>
        new Task<ShippingAgentOrg?> GetByIdAsync(TaxNumber id);

        /// <summary>
        /// Retrieves a set of docks by their IDs.
        /// </summary>
        new Task<List<ShippingAgentOrg>> GetAllByIdsAsync(List<TaxNumber> ids);

        /// <summary>
        /// Adds a new dock to the repository.
        /// </summary>
        new Task<ShippingAgentOrg> AddAsync(ShippingAgentOrg org);

        new Task<List<ShippingAgentOrg>> GetOrgByNameAsync(string name);

       new void RemoveOrg(ShippingAgentOrg entity);

    }
}