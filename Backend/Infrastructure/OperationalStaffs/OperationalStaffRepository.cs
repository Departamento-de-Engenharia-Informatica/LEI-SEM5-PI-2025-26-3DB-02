using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Infrastructure.OperationalStaffs
{

    /// <summary>
    /// Entity Framework Core repository for <see cref="OperationalStaff"/> aggregates.
    /// </summary>
    /// <remarks>
    /// Implements <see cref="IOperationalStaffRepository"/> with EF Core:
    /// - Eager loads Qualifications / Shifts / UnavailabilityWindows where relevant
    /// - Supports flexible search by name (substring, case-insensitive), active flag, and qualification ID
    /// - Uses <c>EF.Property&lt;string&gt;(x, "Name")</c> to filter by the shadow column mapped for the Name value object
    /// </remarks>
    public class OperationalStaffRepository : BaseRepository<OperationalStaff, MecanographicNumber>, IOperationalStaffRepository
    {
        private readonly APBA_PortManagementDbContext _context;

        public OperationalStaffRepository(APBA_PortManagementDbContext context) 
            : base(context.OperationalStaffs)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
        }

        // ---------- Reads ----------

        /// <summary>
        /// Returns all staff members with related data.
        /// </summary>
        public async Task<List<OperationalStaff>> GetAllAsync()
        {
            return await _context.Set<OperationalStaff>()
                .Include(s => s.Qualifications)
                .Include(s => s.Shifts)
                .Include(s => s.UnavailabilityWindows)
                .AsNoTracking()
                .ToListAsync();
        }

        /// <summary>
        /// Returns one staff by ID (mecanographic number) with related data.
        /// </summary>
        public async Task<OperationalStaff?> GetByIdAsync(MecanographicNumber id)
        {
            return await _context.Set<OperationalStaff>()
                .Include(s => s.Qualifications)
                .Include(s => s.Shifts)
                .Include(s => s.UnavailabilityWindows)
                .FirstOrDefaultAsync(s => s.Id.Equals(id));
        }

        /// <summary>
        /// Flexible search by partial name (case-insensitive), active flag, and qualification ID.
        /// </summary>
        /// <param name="name">Full/partial name (case-insensitive substring). Optional.</param>
        /// <param name="active">Filter by active flag. Optional.</param>
        /// <param name="qualificationId">Filter staff that has a specific Qualification ID. Optional.</param>
        public async Task<List<OperationalStaff>> SearchAsync(
            string? name = null, bool? active = null, string? qualificationId = null)
        {
            // Start base query
            var query = _context.Set<OperationalStaff>()
                .Include(s => s.Qualifications)
                .Include(s => s.Shifts)
                .Include(s => s.UnavailabilityWindows)
                .AsQueryable();

            // --- Name filter (FirstName / LastName) ---
            if (!string.IsNullOrWhiteSpace(name))
            {
                var term = $"%{name.Trim()}%";
                query = query.Where(s =>
                    EF.Functions.Like(s.Name.FirstName, term) ||
                    EF.Functions.Like(s.Name.LastName, term)  ||
                    EF.Functions.Like(s.Name.FirstName + " " + s.Name.LastName, term)
                );
            }

            // --- Active filter ---
            if (active.HasValue)
            {
                query = query.Where(s => s.Active == active.Value);
            }

            // --- Qualification filter ---
            if (!string.IsNullOrWhiteSpace(qualificationId))
            {
                var qId = new StringId<Qualification>(qualificationId.Trim());
                query = query.Where(s => s.Qualifications.Any(q => q.Id == qId));
            }

            return await query
                .AsNoTracking()
                .ToListAsync();
        }

        // ---------- Writes ----------

        /// <summary>
        /// Adds a new staff entity to the context.
        /// </summary>
        public async Task AddAsync(OperationalStaff staff)
        {
            ArgumentNullException.ThrowIfNull(staff);
            await _context.Set<OperationalStaff>().AddAsync(staff);
        }

        /// <summary>
        /// Updates an existing staff entity (tracked).
        /// </summary>
        public async Task UpdateAsync(OperationalStaff staff)
        {
            ArgumentNullException.ThrowIfNull(staff);
            _context.Set<OperationalStaff>().Update(staff);
            await Task.CompletedTask;
        }

        /// <summary>
        /// Removes a staff entity from the context (usually not used – prefer Deactivate()).
        /// </summary>
        public async Task RemoveAsync(OperationalStaff staff)
        {
            ArgumentNullException.ThrowIfNull(staff);
            _context.Set<OperationalStaff>().Remove(staff);
            await Task.CompletedTask;
        }
        
        /// <summary>
        /// Checks if there is any staff member linked to the given qualification ID.
        /// Returns true if at least one staff has this qualification.
        /// </summary>
        /// <param name="qualificationId"></param>
        /// <returns></returns>
        /// <exception cref="ArgumentException"></exception>
        public async Task<bool> HasAnyQualificationAsync(string qualificationId)
        {
            var typedId = new StringId<Qualification>(qualificationId);

            return await _context.OperationalStaffs
                .AsNoTracking()
                .AnyAsync(s => s.Qualifications.Any(q => q.Id == typedId));
        }

    }

}