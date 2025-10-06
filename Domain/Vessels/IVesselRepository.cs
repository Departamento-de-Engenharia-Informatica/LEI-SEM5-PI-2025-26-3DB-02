using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.Vessels;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public interface IVesselsRepository: Repository<Vessel, IMO>
    {
    }
}