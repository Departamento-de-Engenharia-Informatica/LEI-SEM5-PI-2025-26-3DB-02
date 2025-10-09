using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public interface IVesselsRepository: IRepository<Vessel, IMO>
    {
    }
}