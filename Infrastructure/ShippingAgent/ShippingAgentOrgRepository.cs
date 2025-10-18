using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.ShippingAgent
{
    /// <summary>
    /// Entity Framework Core implementation of <see cref="IDockRepository"/>.
    /// </summary>
    /// <remarks>
    /// Provides CRUD and query operations for <see cref="Dock"/> aggregates.
    /// Reuses generic logic from <see cref="BaseRepository{T, TId}"/>.
    /// </remarks>
    public class ShippingAgentOrgRepository : BaseRepository<ShippingAgentOrg, TaxNumber>, IShippingAgentOrgRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        public ShippingAgentOrgRepository(APBA_PortManagementDbContext context)
            : base(context.ShippingAgentOrgs)
        {
            _context = context;
        }
         // ------------------------------------------------------------------------
        // 🔹 Basic Queries
        // ------------------------------------------------------------------------

        /// <summary>
        /// Retrieves all shipping agent organizations asynchronously.
        /// Includes their vessels and representatives.
        /// </summary>
        public new async Task<List<ShippingAgentOrg>> GetAllAsync()
        {
            return await _context.ShippingAgentOrgs
                .Include(o => o.Vessels)
                .Include(o => o.AgentReps)
                    .ThenInclude(rep => rep.ScalingRequest)
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Retrieves a single shipping agent organization by its TaxNumber.
        /// </summary>
        public new async Task<ShippingAgentOrg?> GetByIdAsync(TaxNumber id)
        {
            return await _context.ShippingAgentOrgs
                .Include(o => o.Vessels)
                .Include(o => o.AgentReps)
                    .ThenInclude(rep => rep.ScalingRequest)
                .AsNoTracking()
                .FirstOrDefaultAsync(o => o.Id.Equals(id));
        }
        
        

        /// <summary>
        /// Retrieves multiple shipping agent organizations by their IDs.
        /// </summary>
        public new async Task<List<ShippingAgentOrg>> GetAllByIdsAsync(List<TaxNumber> ids)
        {
            var idStrings = ids.Select(i => i.AsString()).ToList();

            return await _context.ShippingAgentOrgs
                .Include(o => o.Vessels)
                .Include(o => o.AgentReps)
                    .ThenInclude(rep => rep.ScalingRequest)
                .Where(o => idStrings.Contains(o.Id.AsString()))
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Adds a new ShippingAgentOrg to the repository.
        /// </summary>
        public new async Task<ShippingAgentOrg> AddAsync(ShippingAgentOrg org)
        {
            var entry = await _context.ShippingAgentOrgs.AddAsync(org);
            return entry.Entity;
        }

        /// <summary>
        /// Removes an existing ShippingAgentOrg from the repository.
        /// </summary>
        public new void RemoveOrg(ShippingAgentOrg entity)
        {
            _context.ShippingAgentOrgs.Remove(entity);
        }

        // ------------------------------------------------------------------------
        // 🔹 Optional: Query Helpers (you can add more as needed)
        // ------------------------------------------------------------------------

        /// <summary>
        /// Retrieves organizations by name (case-insensitive).
        /// </summary>
        public async Task<List<ShippingAgentOrg>> GetOrgByNameAsync(string name)
        {
            var nameVO = new Name(name);

            return await _context.ShippingAgentOrgs
                .Include(o => o.Vessels)
                .Include(o => o.AgentReps)
                    .ThenInclude(rep => rep.ScalingRequest)
                .Where(o => o.Name.Equals(nameVO))
                .AsNoTracking()
                .ToListAsync();
        }
    }
}
  