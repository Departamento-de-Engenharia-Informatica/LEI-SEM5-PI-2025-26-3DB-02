using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.OperationalStaff;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.CargoManifests
{
    /// <summary>
    /// Repository implementation for managing <see cref="CargoManifest"/> aggregates.
    /// </summary>
    public class CargoManifestRepository : BaseRepository<CargoManifest, StringId<CargoManifest>>, ICargoManifestRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        public CargoManifestRepository(APBA_PortManagementDbContext context) : base(context.cargoManifests)
        {
            _context = context;
        }

        /// <summary>
        /// Retrieves a cargo manifest by its strong-typed ID, including its containers.
        /// </summary>
        public async Task<CargoManifest?> GetByIdWithContainersAsync(StringId<CargoManifest> id)
        {
            if (id == null) return null;

            return await _context.cargoManifests
                .Include(cm => cm._containers) // eager load containers
                .FirstOrDefaultAsync(cm => cm.Id.Equals(id));
        }

        /// <summary>
        /// Retrieves all cargo manifests including their containers.
        /// </summary>
        public async Task<List<CargoManifest>> GetAllWithContainersAsync()
        {
            return await _context.cargoManifests
                .Include(cm => cm._containers)
                .ToListAsync();
        }
    }
}