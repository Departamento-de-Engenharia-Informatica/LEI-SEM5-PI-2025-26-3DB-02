using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.VesselVisits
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
                .Select(r => r.AsString())
                .ToList();

            if (allowedRepStrings.Count == 0)
                return new List<VesselVisit>();

            IQueryable<VesselVisit> query = _context.VesselVisits
                .Include(v => v.CargoManifests)
                .Include(v => v.CrewInformation)!.ThenInclude(ci => ci!.CrewMembers)
                .Include(v => v.CrewInformation)!.ThenInclude(ci => ci!.SecurityOfficers)
                .AsNoTracking()
                .AsSplitQuery();

            // Escopo organizacional
            query = query.Where(v => allowedRepStrings.Contains(v.Representative.AsString()));

            // Filtros opcionais
            if (vesselImo is not null)
                query = query.Where(v => v.VesselId == vesselImo);

            if (status is not null)
                query = query.Where(v => v.Status == status);

            if (representativeId is not null)
                query = query.Where(v => v.Representative.Equals(representativeId));

            if (fromEtaUtc is not null)
                query = query.Where(v => v.ETA >= fromEtaUtc.Value);

            if (toEtaUtc is not null)
                query = query.Where(v => v.ETA <= toEtaUtc.Value);

            if (fromEtdUtc is not null)
                query = query.Where(v => v.ETD >= fromEtdUtc.Value);

            if (toEtdUtc is not null)
                query = query.Where(v => v.ETD <= toEtdUtc.Value);

            // Ordenar por ETA por defeito
            query = query.OrderBy(v => v.ETA).ThenBy(v => v.Id.AsString());

            if (skip < 0) skip = 0;
            if (take <= 0) take = 50;

            return await query.Skip(skip).Take(take).ToListAsync();
        }
    }
}