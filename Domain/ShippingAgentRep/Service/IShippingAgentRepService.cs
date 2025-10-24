
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.Services
{
    public interface IShippingAgentRepService
    {
        Task<List<ShippingAgentRepDto>> GetAllAsync();
        Task<ShippingAgentRepDto?> GetByIdAsync(CitizenId id);
        Task<List<ShippingAgentRepDto>> GetByOrgAsync(TaxNumber orgId);
        Task<List<ShippingAgentRepDto>> GetByNameAsync(string name);

        Task<ShippingAgentRepDto> AddAsync(CreateShippingAgentRepDto dto);
        
        Task<ShippingAgentRepDto> AddAsyncWOrg(CreateShippingAgentRepDto dto);
        Task<ShippingAgentRepDto?> UpdateAsync(ShippingAgentRepDto dto);
        Task<ShippingAgentRepDto?> DeleteAsync(CitizenId id);
    }
}
