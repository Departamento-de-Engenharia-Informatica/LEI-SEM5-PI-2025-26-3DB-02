
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.Resources
{
    /// <summary>
    /// Entity Framework Core implementation of <see cref="IResourceRepository"/>.
    /// Mirrors the pattern used by DockRepository (inherits BaseRepository).
    /// </summary>
    public class ResourceRepository
        : BaseRepository<Resource, StringId<Resource>>, IResourceRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Creates a new <see cref="ResourceRepository"/>.
        /// </summary>
        /// <param name="context">Application DbContext.</param>
        public ResourceRepository(APBA_PortManagementDbContext context)
            : base(context.Resources) // reuse BaseRepository generic logic
        {
            _context = context;
        }

        /// <summary>Returns all resources.</summary>
        public new async Task<List<Resource>> GetAllAsync()
        {
            return await _context.Resources
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>Returns one resource by id, or null if not found.</summary>
        public new async Task<Resource?> GetByIdAsync(StringId<Resource> id)
        {
            return await _context.Resources
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id.Equals(id));
        }

        /// <summary>Adds a new resource to the context.</summary>
        public new async Task<Resource> AddAsync(Resource resource)
        {
            var entry = await _context.Resources.AddAsync(resource);
            return entry.Entity;
        }

        /// <summary>Removes a resource from the context.</summary>
        public new void Remove(Resource entity)
        {
            _context.Resources.Remove(entity);
        }

        /// <summary>Attaches an existing resource so EF Core starts tracking changes.</summary>
        public void Attach(Resource resource)
        {
            _context.Attach(resource);
        }
    }
}
