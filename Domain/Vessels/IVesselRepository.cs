using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public interface IVesselRepository
    {
        Task<Vessel?> GetByIdAsync(IMO id);
        Task<List<Vessel>> GetAllAsync();
        Task<Vessel> AddAsync(Vessel vessel);
    }
}