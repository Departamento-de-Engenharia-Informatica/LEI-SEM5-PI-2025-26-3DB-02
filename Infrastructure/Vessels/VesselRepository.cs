using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.Vessels
{
    /// <summary>
    /// Repository implementation for managing <see cref="Vessel"/> aggregates.
    /// </summary>
    public class VesselRepository : BaseRepository<Vessel, Imo>, IVesselRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        public VesselRepository(APBA_PortManagementDbContext context)
            : base(context.Vessels)
        {
            _context = context;
        }

        public async Task<Vessel?> GetByIdWithTypeAsync(Imo imo)
        {
            return await _context.Vessels
                .Include(v => v.VesselType)
                .FirstOrDefaultAsync(v => v.Id.Equals(imo));
        }

        public async Task<Vessel?> GetByIdAsync(Imo id)
        {
            return await _context.Vessels
                .Include(v => v.VesselType)
                .FirstOrDefaultAsync(v => v.Id == id);
        }

        public async Task<Vessel?> GetByNameAsync(Name name)
        {
            if (name == null) throw new ArgumentNullException(nameof(name));

            return await _context.Vessels
                .Include(v => v.VesselType)
                .FirstOrDefaultAsync(v => v.Name.Equals(name));
        }

        public async Task<Vessel?> GetByOperatorAsync(Name operatorName)
        {
            if (operatorName == null) throw new ArgumentNullException(nameof(operatorName));

            return await _context.Vessels
                .Include(v => v.VesselType)
                .FirstOrDefaultAsync(v => v.Operator.Equals(operatorName));
        }


        public async Task<List<Vessel?>> GetByVesselTypeAsync(VesselType vesselType)
        {
            if (vesselType == null) throw new ArgumentNullException(nameof(vesselType));

            return await _context.Vessels
                .Include(v => v.VesselType)
                .Where(v => v.VesselType.Id == vesselType.Id)
                .AsNoTracking()
                .ToListAsync();
        }

        public new async Task<List<Vessel>> GetAllAsync()
        {
            return await _context.Vessels
                .Include(v => v.VesselType)
                .AsNoTracking()
                .ToListAsync();
        }
    }
}
