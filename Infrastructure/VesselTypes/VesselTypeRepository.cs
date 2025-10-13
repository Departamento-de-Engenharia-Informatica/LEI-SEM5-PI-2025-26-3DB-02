using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.VesselTypes
{
    /// <summary>
    /// Entity Framework Core implementation of <see cref="IVesselTypeRepository"/>.
    /// </summary>
    /// <remarks>
    /// Provides CRUD and query operations for <see cref="VesselType"/> aggregates.
    /// Reuses generic logic from <see cref="BaseRepository{T, TId}"/>,
    /// and exposes specific EF Core queries when necessary.
    /// </remarks>
    public class VesselTypeRepository : BaseRepository<VesselType, Name>, IVesselTypeRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Creates a new instance of <see cref="VesselTypeRepository"/>.
        /// </summary>
        /// <param name="context">Application database context.</param>
        public VesselTypeRepository(APBA_PortManagementDbContext context)
            : base(context.VesselTypes)
        {
            _context = context;
        }

        /// <summary>
        /// Retrieves all vessel types from the database.
        /// </summary>
        public new async Task<List<VesselType>> GetAllAsync()
        {
            return await _context.VesselTypes
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Retrieves a specific vessel type by its composite name ID.
        /// </summary>
        /// <param name="id">The vessel type unique <see cref="Name"/> identifier.</param>
        /// <returns>The <see cref="VesselType"/> if found; otherwise, null.</returns>
        public new async Task<VesselType?> GetByIdAsync(Name id)
        {
            return await _context.VesselTypes
                .AsNoTracking()
                .FirstOrDefaultAsync(v => v.Id.FirstName == id.FirstName && v.Id.LastName == id.LastName);
        }

        /// <summary>
        /// Retrieves a vessel type by its description.
        /// </summary>
        /// <param name="description">The description of the vessel type.</param>
        /// <returns>The <see cref="VesselType"/> if found; otherwise, null .</returns>
        public Task<VesselType?> GetByDescriptionAsync(string description)
        {
            var desc = description.Trim().ToLower();
            return _context.VesselTypes
                .AsNoTracking()
                .FirstOrDefaultAsync(v => v.Description.Equals(desc, StringComparison.CurrentCultureIgnoreCase));
        }

        /// <summary>
        /// Adds a new vessel type to the database.
        /// </summary>
        /// <param name="vesselType">The vessel type entity to add.</param>
        /// <returns>The added <see cref="VesselType"/> instance.</returns>
        public new async Task<VesselType> AddAsync(VesselType vesselType)
        {
            var entry = await _context.VesselTypes.AddAsync(vesselType);
            return entry.Entity;
        }

        /// <summary>
        /// Removes a vessel type from the database.
        /// </summary>
        /// <param name="entity">The vessel type entity to remove.</param>
        public new void Remove(VesselType entity)
        {
            _context.VesselTypes.Remove(entity);
        }
        
        /// <summary>
        /// Attaches a vessel type entity to the context for tracking.
        /// </summary>
        /// <param name="entity">The vessel type entity to attach.</param>
        public void Attach(VesselType entity) => _context.Attach(entity);
    }
}