using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Persistence.Repositories
{
    public class VesselRepository : IVesselRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        public VesselRepository(APBA_PortManagementDbContext context)
        {
            _context = context;
        }

        public async Task<Vessel?> GetByIdAsync(IMO id)
        {
            return await _context.Vessels
                .Include(v => v.VesselType) // eager load VesselType
                .ThenInclude(vt => vt.Dimension) // optional if you want dimensions
                .AsNoTracking()
                .FirstOrDefaultAsync(v => v.Id.Equals(id));
        }

        public async Task<List<Vessel>> GetAllAsync()
        {
            return await _context.Vessels
                .Include(v => v.VesselType)
                .ThenInclude(vt => vt.Dimension)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<Vessel> AddAsync(Vessel vessel)
        {
            _context.Vessels.Add(vessel);
            await _context.SaveChangesAsync();
            return vessel;
        }

        public async Task<Vessel> UpdateAsync(Vessel vessel)
        {
            _context.Vessels.Update(vessel);
            await _context.SaveChangesAsync();
            return vessel;
        }

        public async Task RemoveAsync(Vessel vessel)
        {
            _context.Vessels.Remove(vessel);
            await _context.SaveChangesAsync();
        }
    }
}