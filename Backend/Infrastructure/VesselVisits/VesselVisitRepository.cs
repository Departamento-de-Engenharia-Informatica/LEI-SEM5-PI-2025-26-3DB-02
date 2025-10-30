using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits;
using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Infrastructure.VesselVisits
{
    /// <summary>
    /// Entity Framework Core implementation of <see cref="IVesselVisitRepository"/>.
    /// </summary>
    /// <remarks>
    /// Provides CRUD and query operations for <see cref="VesselVisit"/> aggregates.
    /// Inherits generic logic from <see cref="BaseRepository{T, TId}"/>.
    /// </remarks>
    public class VesselVisitRepository : BaseRepository<VesselVisit, StringId<VesselVisit>>, IVesselVisitRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisitRepository"/> class.
        /// </summary>
        /// <param name="context">Application database context.</param>
        public VesselVisitRepository(APBA_PortManagementDbContext context)
            : base(context.VesselVisits)
        {
            _context = context;
        }

        /// <summary>
        /// Retrieves all vessel visits from the database.
        /// </summary>
        public new async Task<List<VesselVisit>> GetAllAsync()
        {
            return await _context.VesselVisits
                .Include(v => v.CargoManifests)
                .Include(v => v.CrewInformation).ThenInclude(ci => ci!.CrewMembers)
                .Include(v => v.CrewInformation).ThenInclude(ci => ci!.SecurityOfficers)
                .AsSplitQuery()
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Retrieves a specific vessel visit by its unique identifier.
        /// </summary>
        /// <param name="id">The visit ID.</param>
        /// <returns>The corresponding <see cref="VesselVisit"/> or null if not found.</returns>
        public new async Task<VesselVisit?> GetByIdAsync(StringId<VesselVisit> id)
        {
            return await _context.VesselVisits
                .Include(v => v.CargoManifests)
                .Include(v => v.CrewInformation).ThenInclude(ci => ci!.CrewMembers)
                .Include(v => v.CrewInformation).ThenInclude(ci => ci!.SecurityOfficers)
                .AsSplitQuery()
                .FirstOrDefaultAsync(v => v.Id.Equals(id));
        }

        /// <summary>
        /// Retrieves multiple vessel visits matching the given list of identifiers.
        /// </summary>
        /// <param name="ids">List of vessel visit identifiers.</param>
        public new async Task<List<VesselVisit>> GetByIdsAsync(List<StringId<VesselVisit>> ids)
        {
            var idStrings = ids.Select(i => i.AsString()).ToList();

            return await _context.VesselVisits
                .Include(v => v.CargoManifests)
                .Include(v => v.CrewInformation).ThenInclude(ci => ci!.CrewMembers)
                .Include(v => v.CrewInformation).ThenInclude(ci => ci!.SecurityOfficers)
                .AsSplitQuery()
                .Where(v => idStrings.Contains(v.Id.AsString()))
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Adds a new vessel visit to the database context.
        /// </summary>
        /// <param name="vesselVisit">The vessel visit entity to add.</param>
        /// <returns>The added <see cref="VesselVisit"/> entity.</returns>
        public new async Task<VesselVisit> AddAsync(VesselVisit vesselVisit)
        {
            var entry = await _context.VesselVisits.AddAsync(vesselVisit);
            return entry.Entity;
        }

        /// <summary>
        /// Removes an existing vessel visit from the database context.
        /// </summary>
        /// <param name="entity">The vessel visit entity to remove.</param>
        public new void Remove(VesselVisit entity)
        {
            _context.VesselVisits.Remove(entity);
        }
        
        /// <summary>
        /// Searches vessel visit records based on the given filters and pagination options.
        /// </summary>
        /// <param name="allowedRepresentativeIds">List of representatives allowed to view the results (by organization scope).</param>
        /// <param name="vesselImo">Optional IMO number of the vessel to filter by.</param>
        /// <param name="status">Optional visit status filter.</param>
        /// <param name="representativeId">Optional specific representative ID filter.</param>
        /// <param name="fromEtaUtc">Optional lower bound for ETA (UTC).</param>
        /// <param name="toEtaUtc">Optional upper bound for ETA (UTC).</param>
        /// <param name="fromEtdUtc">Optional lower bound for ETD (UTC).</param>
        /// <param name="toEtdUtc">Optional upper bound for ETD (UTC).</param>
        /// <param name="skip">Number of records to skip for pagination.</param>
        /// <param name="take">Maximum number of records to return (set to 0 to disable pagination).</param>
        /// <returns>List of <see cref="VesselVisit"/> entities matching the specified criteria.</returns>
        public async Task<List<VesselVisit>> SearchAsync(
            IEnumerable<CitizenId> allowedRepresentativeIds,
            Imo? vesselImo = null,
            Status? status = null,
            CitizenId? representativeId = null,
            DateTime? fromEtaUtc = null,
            DateTime? toEtaUtc = null,
            DateTime? fromEtdUtc = null,
            DateTime? toEtdUtc = null,
            int skip = 0,
            int take = 50)
        {
            var allowedRepStrings = allowedRepresentativeIds
                .Select(r => r.EntityID)
                .ToHashSet(StringComparer.Ordinal);

            var q = _context.VesselVisits
                .Include(v => v.CargoManifests)
                .Include(v => v.CrewInformation).ThenInclude(ci => ci!.CrewMembers)
                .Include(v => v.CrewInformation).ThenInclude(ci => ci!.SecurityOfficers)
                .AsQueryable();

            if (vesselImo is not null)
                q = q.Where(v => v.VesselId == vesselImo);                 

            if (status.HasValue)
                q = q.Where(v => v.Status == status.Value);

            if (fromEtaUtc.HasValue)
                q = q.Where(v => v.ETA >= fromEtaUtc.Value);

            if (toEtaUtc.HasValue)
                q = q.Where(v => v.ETA <= toEtaUtc.Value);

            if (fromEtdUtc.HasValue)
                q = q.Where(v => v.ETD >= fromEtdUtc.Value);

            if (toEtdUtc.HasValue)
                q = q.Where(v => v.ETD <= toEtdUtc.Value);

            // Order in SQL, only ETA
            q = q.OrderBy(v => v.ETA);
            
            var list = await q.ToListAsync();
            
            if(allowedRepStrings.Count > 0)
                list = list.Where(v => allowedRepStrings.Contains(v.Representative.EntityID)).ToList();

            if (representativeId is not null)
                list = list.Where(v => v.Representative.EntityID == representativeId.EntityID).ToList();

            list = list
                .OrderBy(v => v.ETA)
                .ThenBy(v => v.Id.EntityID)
                .ToList();

            if (take > 0)
            {
                if (skip < 0) skip = 0;
                list = list.Skip(skip).Take(take).ToList();
            }    
            

            return list;
        }
        
        /// <summary>
        /// Retrieves all <see cref="VesselVisit"/> records that are approved and assigned to the specified dock.
        /// </summary>
        /// <param name="dockId">
        /// The identifier of the <see cref="Dock"/> to filter by.
        /// </param>
        /// <returns>
        /// A task that represents the asynchronous operation. The task result contains a list of
        /// approved <see cref="VesselVisit"/> entities assigned to the given dock. The query is executed
        /// with <see cref="Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions.AsNoTracking{TEntity}(IQueryable{TEntity})"/>.
        /// </returns>
        /// <remarks>
        /// This method uses a no-tracking query for read-only performance and compares
        /// <c>VesselVisit.Status</c> to <c>Status.Approved</c> and <c>VesselVisit.AssignedDock</c> to <paramref name="dockId"/>.
        /// </remarks>
        public async Task<List<VesselVisit>> FindApprovedByDockAsync(StringId<Dock> dockId)
        {
            var ct = CancellationToken.None;
            return await _context.VesselVisits
                .AsNoTracking()
                .Where(v => v.Status == Status.Approved && v.AssignedDock == dockId)
                .ToListAsync(ct);
        }
    }
}