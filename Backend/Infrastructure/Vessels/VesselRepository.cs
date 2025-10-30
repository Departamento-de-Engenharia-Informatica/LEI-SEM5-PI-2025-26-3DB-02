using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.Vessels;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Vessels
{
    /// <summary>
    /// Repository implementation for managing <see cref="Vessel"/> aggregates.
    /// Provides methods to query and manipulate vessels in the database.
    /// </summary>
    public class VesselRepository : BaseRepository<Vessel, Imo>, IVesselRepository
    {
        /// <summary>
        /// EF Core database context for accessing vessel-related tables.
        /// </summary>
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Initializes a new instance of <see cref="VesselRepository"/> with the given DbContext.
        /// </summary>
        /// <param name="context">Database context instance.</param>
        public VesselRepository(APBA_PortManagementDbContext context)
            : base(context.Vessels) // Pass DbSet<Vessel> to the base repository
        {
            _context = context;
        }

        /// <summary>
        /// Gets a vessel by IMO code including its <see cref="VesselType"/> and <see cref="ShippingAgentOrg"/> owner.
        /// </summary>
        /// <param name="imo">The IMO code of the vessel.</param>
        /// <returns>The vessel if found; otherwise, null.</returns>
        public async Task<Vessel?> GetByIdWithTypeAsync(Imo imo)
        {
            // Include VesselType and Owner to eager-load related entities
            return await _context.Vessels
                .Include(v => v.VesselType)
                .Include(v => v.Owner)
                .FirstOrDefaultAsync(v => v.Id.Equals(imo));
        }

        /// <summary>
        /// Gets a vessel by its identifier including VesselType and Owner.
        /// </summary>
        /// <param name="id">The IMO identifier of the vessel.</param>
        /// <returns>The vessel if found; otherwise, null.</returns>
        public async Task<Vessel?> GetByIdAsync(Imo id)
        {
            return await _context.Vessels
                .Include(v => v.VesselType)
                .Include(v => v.Owner)
                .FirstOrDefaultAsync(v => v.Id == id);
        }

        /// <summary>
        /// Gets a vessel by its name including VesselType and Owner.
        /// </summary>
        /// <param name="name">The name of the vessel.</param>
        /// <returns>The vessel if found; otherwise, null.</returns>
        /// <exception cref="ArgumentNullException">Thrown if <paramref name="name"/> is null.</exception>
        public async Task<Vessel?> GetByNameAsync(Name name)
        {
            if (name == null) throw new ArgumentNullException(nameof(name));

            return await _context.Vessels
                .Include(v => v.VesselType)
                .Include(v => v.Owner)
                .FirstOrDefaultAsync(v => v.Name.Equals(name));
        }

        /// <summary>
        /// Gets a vessel by its operator including VesselType and Owner.
        /// </summary>
        /// <param name="operatorName">The operator name.</param>
        /// <returns>The vessel if found; otherwise, null.</returns>
        /// <exception cref="ArgumentNullException">Thrown if <paramref name="operatorName"/> is null.</exception>
        public async Task<Vessel?> GetByOperatorAsync(Name operatorName)
        {
            if (operatorName == null) throw new ArgumentNullException(nameof(operatorName));

            return await _context.Vessels
                .Include(v => v.VesselType)
                .Include(v => v.Owner)
                .FirstOrDefaultAsync(v => v.Operator.Equals(operatorName));
        }

        /// <summary>
        /// Retrieves all vessels that belong to a specific vessel type.
        /// Includes VesselType and Owner for eager-loading.
        /// </summary>
        /// <param name="vesselType">The vessel type to filter by.</param>
        /// <returns>List of vessels matching the specified type.</returns>
        /// <exception cref="ArgumentNullException">Thrown if <paramref name="vesselType"/> is null.</exception>
        public async Task<List<Vessel?>> GetByVesselTypeAsync(VesselType vesselType)
        {
            if (vesselType == null) throw new ArgumentNullException(nameof(vesselType));

            return await _context.Vessels
                .Include(v => v.VesselType) // Include type
                .Include(v => v.Owner)      // Include owner
                .Where(v => v.VesselType.Id == vesselType.Id)
                .AsNoTracking() // Prevents tracking to improve read performance
                .ToListAsync();
        }

        /// <summary>
        /// Retrieves all vessels from the database including VesselType and Owner.
        /// </summary>
        /// <returns>List of all vessels.</returns>
        public new async Task<List<Vessel>> GetAllAsync()
        {
            return await _context.Vessels
                .Include(v => v.VesselType)
                .Include(v => v.Owner)
                .AsNoTracking()
                .ToListAsync();
        }
        
        /// <summary>
        /// Gets an organization by its identifier.
        /// </summary>
        /// <param name="orgId">The TaxNumber identifier of the organization.</param>
        /// <returns>The organization if found; otherwise, null.</returns>
        public async Task<Vessel?> GetByOrganizationIdAsync(TaxNumber orgId)
            => await _context.Vessels.FirstOrDefaultAsync(v => v.Owner.Id == orgId);
    }
}
