using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Infrastructure.StorageAreas
{
    /// <summary>
    /// Entity Framework Core implementation of <see cref="IStorageAreaRepository"/>.
    /// </summary>
    /// <remarks>
    /// Provides CRUD and query operations for <see cref="StorageArea"/> entities.
    /// Inherits from <see cref="BaseRepository{T, TId}"/> to reuse generic repository logic,
    /// while adding storage-area–specific operations.
    /// </remarks>
    public class StorageAreaRepository : BaseRepository<StorageArea, StringId<StorageArea>>, IStorageAreaRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Initializes a new instance of the <see cref="StorageAreaRepository"/> class.
        /// </summary>
        /// <param name="context">The EF Core database context used for persistence.</param>
        public StorageAreaRepository(APBA_PortManagementDbContext context)
            : base(context.StorageAreas)
        {
            _context = context;
        }

        /// <summary>
        /// Retrieves all storage areas from the database.
        /// </summary>
        /// <returns>A list of all <see cref="StorageArea"/> entities.</returns>
        public new async Task<List<StorageArea>> GetAllAsync()
        {
            return await _context.StorageAreas
                .Include(sa => sa.Docks)
                .ThenInclude(d => d.AllowedVesselTypes)
                .Include(sa => sa.Docks)
                .ThenInclude(d => d.Resources)
                .ThenInclude(r => r.Qualifications)
                .AsSplitQuery()
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Retrieves a specific storage area by its unique identifier.
        /// </summary>
        /// <param name="id">The strongly-typed ID of the storage area.</param>
        /// <returns>The corresponding <see cref="StorageArea"/> entity, or <c>null</c> if not found.</returns>
        public new async Task<StorageArea?> GetByIdAsync(StringId<StorageArea> id)
        {
            return await _context.StorageAreas
                .Include(sa => sa.Docks)
                .ThenInclude(d => d.AllowedVesselTypes)
                .Include(sa => sa.Docks)
                .ThenInclude(d => d.Resources)
                .ThenInclude(r => r.Qualifications)
                .AsSplitQuery()
                .AsNoTracking()
                .FirstOrDefaultAsync(a => a.Id.Equals(id));
        }

        /// <summary>
        /// Retrieves multiple storage areas matching the provided list of identifiers.
        /// </summary>
        /// <param name="ids">A list of strongly-typed storage area IDs.</param>
        /// <returns>A list of matching <see cref="StorageArea"/> entities.</returns>
        public new async Task<List<StorageArea>> GetByIdsAsync(List<StringId<StorageArea>> ids)
        {
            var idStrings = ids.Select(i => i.AsString()).ToList();

            return await _context.StorageAreas
                .Include(sa => sa.Docks)
                .Where(a => idStrings.Contains(a.Id.AsString()))
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Adds a new storage area to the persistence context.
        /// </summary>
        /// <param name="storageArea">The <see cref="StorageArea"/> entity to persist.</param>
        /// <returns>The persisted entity instance.</returns>
        public new async Task<StorageArea> AddAsync(StorageArea storageArea)
        {
            var entry = await _context.StorageAreas.AddAsync(storageArea);
            return entry.Entity;
        }

        /// <summary>
        /// Removes a storage area from the persistence context.
        /// </summary>
        /// <param name="entity">The storage area entity to delete.</param>
        public new void Remove(StorageArea entity)
        {
            _context.StorageAreas.Remove(entity);
        }
    }
}