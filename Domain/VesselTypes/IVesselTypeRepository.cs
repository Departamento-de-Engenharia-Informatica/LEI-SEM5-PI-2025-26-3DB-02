using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselTypes
{
    public interface IVesselTypeRepository
    {
        Task<List<VesselType>> GetAllAsync();
        Task<VesselType?> GetByIdAsync(Name id);
        Task<List<VesselType>> GetByIdsAsync(List<Name> ids);
        Task<VesselType> AddAsync(VesselType vesselType);
    }
}