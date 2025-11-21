using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Repository;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Infrastructure.ShippingAgent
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

        /// <summary>
        /// Retrieves all shipping agent representatives.
        /// Includes their organization and scaling request.
        /// </summary>
        public new async Task<List<ShippingAgentRep>> GetAllAsync()
        {
            return await _context.ShippingAgentReps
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
                .Include(r => r.ScalingRequest)
                .FirstOrDefaultAsync(r => r.Id.Equals(id));
        }

        /// <summary>
        /// Retrieves representatives belonging to a specific organization.
        /// </summary>
        public async Task<List<ShippingAgentRep>> GetByOrgAsync(TaxNumber orgTaxNumber)
        {
            return await _context.ShippingAgentReps
                .Include(r => r.ScalingRequest)
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Retrieves representatives by name (partial match, case-insensitive).
        /// </summary>
        public async Task<List<ShippingAgentRep>> GetByNameAsync(string name)
        {
            if (string.IsNullOrWhiteSpace(name))
                return new List<ShippingAgentRep>();

            string search = name.Trim();

            // 1) Load all reps with related data into memory
            var reps = await _context.ShippingAgentReps
                .Include(r => r.ScalingRequest)
                .AsNoTracking()
                .ToListAsync();

            // 2) Filter in memory using the Name value object (safe)
            return reps
                .Where(r =>
                    r.Name != null &&
                    r.Name.ToString()
                        .Contains(search, StringComparison.InvariantCultureIgnoreCase)
                )
                .ToList();
        }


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
        public void RemoveRep(ShippingAgentRep rep)
        {
            _context.ShippingAgentReps.Remove(rep);
        }
        
        public async Task<List<CitizenId>> GetIdsByOrganizationAsync(TaxNumber organizationTaxNumber)
        {
            return await _context.ShippingAgentReps
                .Where(r => r.OrgTaxNumber == organizationTaxNumber)
                .Select(r => r.Id)
                .AsNoTracking()
                .ToListAsync();
        }
    }
}
