using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.Docks
{
    /// <summary>
    /// Entity Framework Core implementation of <see cref="IDockRepository"/>.
    /// </summary>
    /// <remarks>
    /// Provides CRUD and query operations for <see cref="Dock"/> aggregates.
    /// Reuses generic logic from <see cref="BaseRepository{T, TId}"/>.
    /// </remarks>
    public class DockRepository : BaseRepository<Dock, StringId<Dock>>, IDockRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Creates a new instance of <see cref="DockRepository"/>.
        /// </summary>
        /// <param name="context">Application DbContext.</param>
        public DockRepository(APBA_PortManagementDbContext context)
            : base(context.Docks)
        {
            _context = context;
        }

        /// <summary>
        /// Returns all docks.
        /// </summary>
        public new async Task<List<Dock>> GetAllAsync()
        {
            return await _context.Docks
                .Include(d => d.Resources)
                .Include(d => d.AllowedVesselTypes)     
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Returns a dock by its ID, or null if not found.
        /// </summary>
        public new async Task<Dock?> GetByIdAsync(StringId<Dock> id)
        {
            return await _context.Docks
                .Include(d => d.Resources)
                .Include(d => d.AllowedVesselTypes)     
                .AsNoTracking()
                .FirstOrDefaultAsync(d => d.Id.Equals(id));
        }
        
        /// <summary>
        /// Returns a dock by its ID, or null if not found.
        /// </summary>
        public new async Task<Dock?> GetDockIdAsync(StringId<Dock> id)
        {
            return await _context.Docks
                .Include(d => d.Resources)
                .Include(d => d.AllowedVesselTypes)     
                .FirstOrDefaultAsync(d => d.Id.Equals(id));
        }

        /// <summary>
        /// Returns docks that match any of the provided IDs.
        /// </summary>
        public new async Task<List<Dock>> GetByIdsAsync(List<StringId<Dock>> ids)
        {
            var idStrings = ids.Select(i => i.AsString()).ToList();

            return await _context.Docks
                .Include(d => d.Resources)
                .Include(d => d.AllowedVesselTypes)    
                .Where(d => idStrings.Contains(d.Id.AsString()))
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Adds a new dock to the context.
        /// </summary>
        public new async Task<Dock> AddAsync(Dock dock)
        {
            var entry = await _context.Docks.AddAsync(dock);
            return entry.Entity;
        }

        /// <summary>
        /// Removes a dock from the context.
        /// </summary>
        public new void Remove(Dock entity)
        {
            _context.Docks.Remove(entity);
        }
        
        /// <summary>
        /// Retrieves docks whose name contains the specified text (case-insensitive).
        /// </summary>
        public Task<List<Dock>> GetByNameAsync(string name)
        {
            var vo = new Name(name);
            return _context.Docks
                .Include(d => d.Resources)
                .Include(d => d.AllowedVesselTypes)    
                .Where(d => d.Name == vo).ToListAsync();
        }
        
        /// <summary>
        /// Retrieves docks that can accommodate vessels of the specified type.
        /// </summary>
        public Task<List<Dock>> GetByVesselTypeIdAsync(Name vesselTypeId)
        {
            return _context.Docks
                .Include(d => d.Resources)
                .Include(d => d.AllowedVesselTypes)
                .Where(d => d.AllowedVesselTypes.Any(vt => vt.Id == vesselTypeId))
                .AsNoTracking()
                .ToListAsync();
        }
        
        /// <summary>
        /// Retrieves docks located at the specified terminal and berth.
        /// </summary>
        public Task<List<Dock>> GetByTerminalAndBerthAsync(string terminal, string berth)
        {
            var t = terminal.Trim();
            var b = berth.Trim();

            return _context.Docks
                .Include(d => d.Resources)
                .Include(d => d.AllowedVesselTypes)    
                .Where(d => d.Location.TerminalName == t && d.Location.BerthCode == b)
                .ToListAsync();
        }
    }
}