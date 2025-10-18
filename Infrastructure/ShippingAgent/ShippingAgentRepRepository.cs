using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.ShippingAgent
{
    /// <summary>
    /// Entity Framework Core implementation of <see cref="IShippingAgentRepRepository"/>.
    /// </summary>
    /// <remarks>
    /// Provides CRUD and query operations for <see cref="ShippingAgentRep"/> aggregates.
    /// Uses <see cref="BaseRepository{T, TId}"/> for common functionality.
    /// </remarks>
    public class ShippingAgentRepRepository 
        : BaseRepository<ShippingAgentRep, CitizenId>, IShippingAgentRepRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        public ShippingAgentRepRepository(APBA_PortManagementDbContext context)
            : base(context.ShippingAgentReps)
        {
            _context = context;
        }

        // ------------------------------------------------------------------------
        // 🔹 Basic Queries
        // ------------------------------------------------------------------------

        /// <summary>
        /// Retrieves all shipping agent representatives.
        /// Includes their organization and scaling request.
        /// </summary>
        public new async Task<List<ShippingAgentRep>> GetAllAsync()
        {
            return await _context.ShippingAgentReps
                .Include(r => r.Org)
                .Include(r => r.ScalingRequest)
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Retrieves a representative by their citizen ID.
        /// </summary>
        public new async Task<ShippingAgentRep?> GetByIdAsync(CitizenId id)
        {
            return await _context.ShippingAgentReps
                .Include(r => r.Org)
                .Include(r => r.ScalingRequest)
                .AsNoTracking()
                .FirstOrDefaultAsync(r => r.Id.Equals(id));
        }

        /// <summary>
        /// Retrieves representatives belonging to a specific organization.
        /// </summary>
        public async Task<List<ShippingAgentRep>> GetByOrgAsync(TaxNumber orgTaxNumber)
        {
            return await _context.ShippingAgentReps
                .Include(r => r.Org)
                .Include(r => r.ScalingRequest)
                .Where(r => r.Org.Id.Equals(orgTaxNumber))
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Retrieves representatives by name (partial match, case-insensitive).
        /// </summary>
        public async Task<List<ShippingAgentRep>> GetByNameAsync(string name)
        {
            var lower = name.ToLowerInvariant();

            return await _context.ShippingAgentReps
                .Include(r => r.Org)
                .Include(r => r.ScalingRequest)
                .Where(r => EF.Functions.Like(r.Name.AsString().ToLower(), $"%{lower}%"))
                .AsNoTracking()
                .ToListAsync();
        }

        // ------------------------------------------------------------------------
        // 🔹 Write Operations
        // ------------------------------------------------------------------------

        /// <summary>
        /// Adds a new representative to the repository.
        /// </summary>
        public new async Task<ShippingAgentRep> AddAsync(ShippingAgentRep rep)
        {
            var entry = await _context.ShippingAgentReps.AddAsync(rep);
            return entry.Entity;
        }

        /// <summary>
        /// Removes a representative from the repository.
        /// </summary>
        public new void RemoveRep(ShippingAgentRep rep)
        {
            _context.ShippingAgentReps.Remove(rep);
        }
    }
}
