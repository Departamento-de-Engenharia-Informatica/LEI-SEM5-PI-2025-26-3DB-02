using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.OperationalStaff;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.CargoManifests
{
    /// <summary>
    /// Repository implementation for managing <see cref="CargoManifest"/> aggregates.
    /// Provides database operations such as retrieval with eager loading of related entities.
    /// </summary>
    public class CargoManifestRepository : BaseRepository<CargoManifest, StringId<CargoManifest>>, ICargoManifestRepository
    {
        /// <summary>
        /// The EF Core database context used for data access.
        /// </summary>
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Initializes a new instance of the <see cref="CargoManifestRepository"/> class.
        /// </summary>
        /// <param name="context">The database context injected via dependency injection.</param>
        public CargoManifestRepository(APBA_PortManagementDbContext context)
            : base(context.CargoManifests)
        {
            _context = context;
        }

        /// <summary>
        /// Retrieves a specific <see cref="CargoManifest"/> by its ID, including its associated containers.
        /// </summary>
        /// <param name="id">The strong-typed identifier of the cargo manifest.</param>
        /// <returns>
        /// The <see cref="CargoManifest"/> instance if found; otherwise, <c>null</c>.
        /// </returns>
        public async Task<CargoManifest?> GetByIdWithContainersAsync(StringId<CargoManifest> id)
        {
            if (id == null) return null;

            return await _context.CargoManifests
                .Include(cm => cm._containers) // eager load containers
                .FirstOrDefaultAsync(cm => cm.Id.Equals(id));
        }

        /// <summary>
        /// Retrieves all <see cref="CargoManifest"/> entities from the database,
        /// including their container collections.
        /// </summary>
        /// <returns>
        /// A list of all cargo manifests with their associated containers.
        /// </returns>
        public async Task<List<CargoManifest>> GetAllWithContainersAsync()
        {
            return await _context.CargoManifests
                .Include(cm => cm._containers)
                .ToListAsync();
        }
    }
}