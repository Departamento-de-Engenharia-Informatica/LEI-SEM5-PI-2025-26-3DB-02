using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.Vessels
{
    /// <summary>
    /// Repository implementation for managing <see cref="Vessel"/> aggregates.
    /// </summary>
    /// <remarks>
    /// Inherits from <see cref="BaseRepository{TEntity, TEntityId}"/> to provide common
    /// asynchronous CRUD operations using Entity Framework Core.
    /// </remarks>
    public class VesselRepository : BaseRepository<Vessel, Imo>, IVesselRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselRepository"/> class.
        /// </summary>
        /// <param name="context">The application's database context containing the <see cref="Vessel"/> DbSet.</param>
        public VesselRepository(APBA_PortManagementDbContext context)
            : base(context.Vessels)
        {
            _context = context;
        }

        /// <summary>
        /// Retrieves a vessel by its IMO, including its VesselType.
        /// </summary>
        public async Task<Vessel?> GetByIdWithTypeAsync(Imo imo)
        {
            return await _context.Vessels
                .Include(v => v.VesselType)
                .FirstOrDefaultAsync(v => v.Id.Equals(imo));
        }

        /// <summary>
        /// Retrieves a vessel by its string ID, including its VesselType.
        /// </summary>
        public async Task<Vessel?> GetByIdAsync(string id)
        {
            if (string.IsNullOrWhiteSpace(id))
                return null;

            Imo imo;
            try
            {
                imo = new Imo(id);
            }
            catch (ArgumentException)
            {
                return null;
            }

            return await _context.Vessels
                .Include(v => v.VesselType)
                .FirstOrDefaultAsync(v => v.Id.Equals(imo));
        }
        
        /// <summary>
        /// Retrieves all vessel types from the database.
        /// </summary>
        public new async Task<List<Vessel>> GetAllAsync()
        {
            return await _context.Vessels
                .Include(v => v.VesselType)
                .AsNoTracking()
                .ToListAsync();
        }
        
        /// <summary>
        /// Adds a new Vessel to the database and returns it.
        /// </summary>
        public async Task<Vessel> AddAsync(Vessel vessel)
        {
            if (vessel == null)
                throw new ArgumentNullException(nameof(vessel));

            await _context.Vessels.AddAsync(vessel);
            return vessel; // The entity will be tracked and saved on CommitAsync
        }
    }
}
