using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.DTO;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Service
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
