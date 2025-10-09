using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure.Shared;

namespace APBA_PortManagementAPI.Infrastructure.VesselTypes
{
    public class VesselTypeRepository : BaseRepository<VesselType, Name>, IVesselTypeRepository
    {
        public VesselTypeRepository(APBA_PortManagementDbContext context) : base(context.VesselTypes)
        {
        }
    }
}