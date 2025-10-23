// File: Infrastructure/Resources/ResourceRepository.cs
using System.Collections.Generic;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.Resources
{
    /// <summary>
    /// EF repository for <see cref="Resource"/>.
    /// Eager-loads <see cref="Resource.Qualifications"/> for read paths.
    /// </summary>
    public sealed class ResourceRepository
        : BaseRepository<Resource, StringId<Resource>>, IResourceRepository
    {
        private readonly APBA_PortManagementDbContext _ctx;

        public ResourceRepository(APBA_PortManagementDbContext ctx)
            : base(ctx.Resources)
        {
            _ctx = ctx;
        }

        /// <summary>Returns all resources including their qualifications (no tracking).</summary>
        public new async Task<List<Resource>> GetAllAsync()
            => await _ctx.Resources
                .Include(r => r.Qualifications)
                .AsNoTracking()
                .ToListAsync()
                .ConfigureAwait(false);

        /// <summary>Returns a single resource by id including qualifications (tracking).</summary>
        public new async Task<Resource?> GetByIdAsync(StringId<Resource> id)
            => await _ctx.Resources
                .Include(r => r.Qualifications)
                .FirstOrDefaultAsync(r => r.Id.Equals(id))
                .ConfigureAwait(false);

        /// <summary>Adds a new resource to the context.</summary>
        public new async Task<Resource> AddAsync(Resource entity)
        {
            var e = await _ctx.Resources.AddAsync(entity).ConfigureAwait(false);
            return e.Entity;
        }

        /// <summary>Removes a resource from the context.</summary>
        public new void Remove(Resource entity) => _ctx.Resources.Remove(entity);

        /// <summary>Attaches a detached entity so EF Core starts tracking it.</summary>
        public void Attach(Resource entity) => _ctx.Attach(entity);
    }
}
