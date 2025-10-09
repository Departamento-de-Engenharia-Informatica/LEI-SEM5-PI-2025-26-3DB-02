using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Infrastructure.Shared;

namespace APBA_PortManagementAPI.Infrastructure.Vessels
{
    public class VesselRepository : BaseRepository<Vessel, IMO>, IVesselRepository
    {
        public VesselRepository(APBA_PortManagementDbContext context) : base(context.Vessels)
        {
        }
    }
}