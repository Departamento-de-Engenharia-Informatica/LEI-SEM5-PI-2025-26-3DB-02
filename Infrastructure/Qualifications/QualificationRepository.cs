using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.Qualifications
{
    /// <summary>
    /// Entity Framework Core implementation of <see cref="IQualificationRepository"/>.
    /// </summary>
    /// <remarks>
    /// Provides CRUD and query operations for <see cref="Qualification"/> aggregates.
    /// Reuses generic repository logic from <see cref="BaseRepository{T, TId}"/>.
    /// </remarks>
    public sealed class QualificationRepository : BaseRepository<Qualification, StringId<Qualification>>,
        IQualificationRepository
    {
        
        private readonly APBA_PortManagementDbContext _context;
        
        /// <summary>
        /// Initializes a new instance of the <see cref="QualificationRepository"/> class.
        /// </summary>
        /// <param name="context">The application's database context.</param>
        public QualificationRepository(APBA_PortManagementDbContext context)
            : base(context.Qualifications)
        {
            _context = context;
        }
        
        /// <summary>
        /// Retrieves all qualifications from the database.
        /// </summary>
        /// <returns>A list of all <see cref="Qualification"/> entities.</returns>
        public new async Task<List<Qualification>> GetAllAsync()
        {
            return await _context.Qualifications
                .AsNoTracking()
                .ToListAsync();
        }
        
        /// <summary>
        /// Retrieves a specific qualification by its unique identifier.
        /// </summary>
        /// <param name="id">The strongly-typed ID of the qualification.</param>
        /// <returns>The corresponding <see cref="Qualification"/> entity, or null if not found.</returns>
        public new async Task<Qualification?> GetByIdAsync(StringId<Qualification> id)
        {
            return await _context.Qualifications
                .FirstOrDefaultAsync(q => q.Id.Equals(id));
        }
        
        /// <summary>
        /// Retrieves a qualification by its description.
        /// </summary>
        /// <param name="description">The description of the qualification.</param>
        /// <returns>The <see cref="Qualification"/> if found; otherwise, null .</returns>
        public Task<Qualification?> GetByDescriptionAsync(string description)
        {
            var desc = (description ?? string.Empty).Trim().ToLower();
            
            return _context.Qualifications
                .AsNoTracking()
                .FirstOrDefaultAsync(q => q.Description.ToLower() == desc);
        }
        
        /// <summary>
        /// Verifies if a qualification with the same description already exists
        /// </summary>
        /// <param name="description"></param>
        /// <returns></returns>
        public async Task<bool> ExistsByDescriptionAsync(string description)
        {
            var norm = description.Trim().ToLower();
            return await _context.Qualifications
                .AsNoTracking()
                .AnyAsync(q => q.Description.ToLower() == norm);
        }
        
        /// <summary>
        /// Adds a new qualification entity to the context.
        /// </summary>
        /// <param name="qualification">The qualification to be added.</param>
        /// <returns>A task representing the asynchronous operation.</returns>
        public async Task AddAsync(Qualification qualification)
        {
            await _context.Qualifications.AddAsync(qualification);
        }
        
        /// <summary>
        /// Removes an existing qualification entity from the context.
        /// </summary>
        /// <param name="qualification">The qualification to be removed.</param>
        public void Remove(Qualification qualification)
        {
            _context.Qualifications.Remove(qualification);
        }
    }

}
