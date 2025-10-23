// File: Infrastructure/Docks/DockRepository.cs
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
    /// Entity Framework Core implementation of <see cref="IDockRepository"/>.
    /// Handles all queries related to docks, including their associated resources,
    /// allowed vessel types, and nested resource qualifications.
    /// </summary>
    /// <remarks>
    /// Always loads:
    ///  - d.Resources (1:N, via FK DockId)
    ///  - r.Qualifications (M:N)
    ///  - d.AllowedVesselTypes (M:N)
    /// Uses AsSplitQuery() to avoid Cartesian explosions when loading multiple collections.
    /// </remarks>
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
        /// Base query for read-only scenarios (no tracking), including
        /// Resources with Qualifications and AllowedVesselTypes.
        /// </summary>
        private IQueryable<Dock> QueryWithIncludesNoTracking() =>
            _context.Docks
                .Include(d => d.Resources)
                    .ThenInclude(r => r.Qualifications)
                .Include(d => d.AllowedVesselTypes)
                .AsSplitQuery()
                .AsNoTracking();

        /// <summary>
        /// Base query for tracked (update) scenarios, including
        /// Resources with Qualifications and AllowedVesselTypes.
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
        /// Returns all docks with their resources (and qualifications),
        /// and allowed vessel types (no tracking).
        /// </summary>
        public new async Task<List<Dock>> GetAllAsync()
            => await QueryWithIncludesNoTracking().ToListAsync().ConfigureAwait(false);

        /// <summary>
        /// Returns a dock by its ID (no tracking), or null if not found.
        /// </summary>
        public new async Task<Dock?> GetByIdAsync(StringId<Dock> id)
            => await QueryWithIncludesNoTracking()
                .FirstOrDefaultAsync(d => d.Id.Equals(id))
                .ConfigureAwait(false);

        /// <summary>
        /// Returns a dock by its ID (tracking mode) — useful for update operations.
        /// </summary>
        public new async Task<Dock?> GetDockIdAsync(StringId<Dock> id)
            => await QueryWithIncludesTracking()
                .FirstOrDefaultAsync(d => d.Id.Equals(id))
                .ConfigureAwait(false);

        /// <summary>
        /// Returns docks that match any of the provided IDs (no tracking).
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
        /// Adds a new dock entity to the context.
        /// </summary>
        public new async Task<Dock> AddAsync(Dock dock)
        {
            var entry = await _context.Docks.AddAsync(dock).ConfigureAwait(false);
            return entry.Entity;
        }

        /// <summary>
        /// Removes the specified dock entity from the context.
        /// </summary>
        public new void Remove(Dock entity) => _context.Docks.Remove(entity);

        /// <summary>
        /// Returns docks whose name equals the specified string (exact match).
        /// </summary>
        public Task<List<Dock>> GetByNameAsync(string name)
        {
            var vo = new Name(name);
            return QueryWithIncludesNoTracking()
                .Where(d => d.Name == vo)
                .ToListAsync();
        }

        /// <summary>
        /// Returns docks that allow vessels of the specified type.
        /// </summary>
        public Task<List<Dock>> GetByVesselTypeIdAsync(Name vesselTypeId)
            => QueryWithIncludesNoTracking()
                .Where(d => d.AllowedVesselTypes.Any(vt => vt.Id == vesselTypeId))
                .ToListAsync();

        /// <summary>
        /// Returns docks located at a specific terminal and berth.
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
