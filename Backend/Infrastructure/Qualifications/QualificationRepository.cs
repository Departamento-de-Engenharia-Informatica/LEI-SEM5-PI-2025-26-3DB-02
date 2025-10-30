using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Qualifications
{
    /// <summary>
    /// Entity Framework Core repository for the <see cref="Qualification"/> aggregate.
    /// Provides read/write access to qualifications using a strongly-typed ID.
    /// </summary>
    public sealed class QualificationRepository
        : BaseRepository<Qualification, StringId<Qualification>>, IQualificationRepository
    {
        private readonly APBA_PortManagementDbContext _ctx;

        public QualificationRepository(APBA_PortManagementDbContext ctx)
            : base(ctx.Qualifications)
        {
            _ctx = ctx;
        }

        /// <summary>
        /// Retrieves all qualifications (no tracking).
        /// </summary>
        public async Task<List<Qualification>> GetAllAsync()
            => await _ctx.Qualifications.AsNoTracking().ToListAsync();

        /// <summary>
        /// Retrieves a qualification by its strongly-typed ID.
        /// </summary>
        public async Task<Qualification?> GetByIdAsync(StringId<Qualification> id)
            => await _ctx.Qualifications.FirstOrDefaultAsync(q => q.Id.Equals(id));

        /// <summary>
        /// Retrieves a set of qualifications by their IDs.
        /// </summary>
        public async Task<List<Qualification>> GetByIdsAsync(IEnumerable<StringId<Qualification>> ids)
        {
            var set = ids.ToHashSet();
            return await _ctx.Qualifications.Where(q => set.Contains(q.Id)).ToListAsync();
        }

        /// <summary>
        /// Retrieves a qualification by its description (exact match).
        /// </summary>
        public async Task<Qualification?> GetByDescriptionAsync(string description)
            => await _ctx.Qualifications.FirstOrDefaultAsync(q => q.Description == description);

        /// <summary>
        /// Checks whether a qualification with the given description exists.
        /// </summary>
        public async Task<bool> ExistsByDescriptionAsync(string description)
            => await _ctx.Qualifications.AnyAsync(q => q.Description == description);

        /// <summary>
        /// Adds a new qualification to the context (persist on UnitOfWork commit).
        /// </summary>
        public async Task AddAsync(Qualification qualification)
            => await _ctx.Qualifications.AddAsync(qualification);

        /// <summary>
        /// Removes an existing qualification from the context (persist on UnitOfWork commit).
        /// </summary>
        public void Remove(Qualification qualification)
            => _ctx.Qualifications.Remove(qualification);
    }
}
