using System.Linq;
using System.Threading.Tasks;
using System.Collections.Generic;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.Docks
{
    /// <summary>
    /// EF Core repository for <see cref="Dock"/> aggregates.
    /// Loads associated <c>Resources</c> (1:N), their <c>Qualifications</c> (M:N),
    /// and <c>AllowedVesselTypes</c> (M:N). Uses <see cref="EntityFrameworkQueryableExtensions.AsSplitQuery{TEntity}(IQueryable{TEntity})"/>
    /// to avoid Cartesian product issues when including multiple collections.
    /// </summary>
    public sealed class DockRepository : BaseRepository<Dock, StringId<Dock>>, IDockRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        public DockRepository(APBA_PortManagementDbContext context)
            : base(context.Docks)
        {
            _context = context;
        }

        // ------------------------------------------------------------
        //   Internal base queries (with Includes)
        // ------------------------------------------------------------

        /// <summary>
        /// Base query for read scenarios (no tracking), including:
        /// Resources → Qualifications, and AllowedVesselTypes.
        /// </summary>
        private IQueryable<Dock> QueryWithIncludesNoTracking() =>
            _context.Docks
                .Include(d => d.Resources)
                    .ThenInclude(r => r.Qualifications)
                .Include(d => d.AllowedVesselTypes)
                .AsSplitQuery()
                .AsNoTracking();

        /// <summary>
        /// Base query for update scenarios (tracked), including:
        /// Resources → Qualifications, and AllowedVesselTypes.
        /// </summary>
        private IQueryable<Dock> QueryWithIncludesTracking() =>
            _context.Docks
                .Include(d => d.Resources)
                    .ThenInclude(r => r.Qualifications)
                .Include(d => d.AllowedVesselTypes)
                .AsSplitQuery();

        // ------------------------------------------------------------
        //   CRUD and query operations
        // ------------------------------------------------------------

        /// <summary>
        /// Gets all docks with resources (and their qualifications) and allowed vessel types.
        /// </summary>
        public new async Task<List<Dock>> GetAllAsync()
            => await QueryWithIncludesNoTracking().ToListAsync().ConfigureAwait(false);

        /// <summary>
        /// Gets a dock by its ID (no tracking). Returns <c>null</c> if not found.
        /// </summary>
        public new async Task<Dock?> GetByIdAsync(StringId<Dock> id)
            => await QueryWithIncludesNoTracking()
                .FirstOrDefaultAsync(d => d.Id.Equals(id))
                .ConfigureAwait(false);

        /// <summary>
        /// Gets a dock by its ID in tracking mode (intended for updates).
        /// </summary>
        public new async Task<Dock?> GetDockIdAsync(StringId<Dock> id)
            => await QueryWithIncludesTracking()
                .FirstOrDefaultAsync(d => d.Id.Equals(id))
                .ConfigureAwait(false);

        /// <summary>
        /// Gets all docks whose IDs match the provided list (no tracking).
        /// </summary>
        public new async Task<List<Dock>> GetByIdsAsync(List<StringId<Dock>> ids)
        {
            var idStrings = ids.Select(i => i.AsString()).ToHashSet();
            return await QueryWithIncludesNoTracking()
                .Where(d => idStrings.Contains(d.Id.AsString()))
                .ToListAsync()
                .ConfigureAwait(false);
        }

        /// <summary>
        /// Adds a new dock to the context.
        /// </summary>
        public new async Task<Dock> AddAsync(Dock dock)
        {
            var entry = await _context.Docks.AddAsync(dock).ConfigureAwait(false);
            return entry.Entity;
        }

        /// <summary>
        /// Removes the specified dock from the context.
        /// </summary>
        public new void Remove(Dock entity) => _context.Docks.Remove(entity);

        /// <summary>
        /// Gets docks whose name equals the provided text (exact match).
        /// </summary>
        public Task<List<Dock>> GetByNameAsync(string name)
        {
            var vo = new Name(name);
            return QueryWithIncludesNoTracking()
                .Where(d => d.Name == vo)
                .ToListAsync();
        }

        /// <summary>
        /// Gets docks that allow vessels of the specified vessel type identifier.
        /// </summary>
        public Task<List<Dock>> GetByVesselTypeIdAsync(Name vesselTypeId)
            => QueryWithIncludesNoTracking()
                .Where(d => d.AllowedVesselTypes.Any(vt => vt.Id == vesselTypeId))
                .ToListAsync();

        /// <summary>
        /// Gets docks located at the given terminal and berth (exact match).
        /// </summary>
        public Task<List<Dock>> GetByTerminalAndBerthAsync(string terminal, string berth)
        {
            var t = terminal.Trim();
            var b = berth.Trim();

            return QueryWithIncludesNoTracking()
                .Where(d => d.Location.TerminalName == t && d.Location.BerthCode == b)
                .ToListAsync();
        }
    }
}
