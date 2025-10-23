using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure.Qualifications
{
    /// <summary>EF Core repository for Qualification.</summary>
    public sealed class QualificationRepository
        : BaseRepository<Qualification, StringId<Qualification>>, IQualificationRepository
    {
        private readonly APBA_PortManagementDbContext _ctx;

        public QualificationRepository(APBA_PortManagementDbContext ctx)
            : base(ctx.Qualifications)
        {
            _ctx = ctx;
        }

        public async Task<List<Qualification>> GetAllAsync()
            => await _ctx.Qualifications.AsNoTracking().ToListAsync();

        public async Task<Qualification?> GetByIdAsync(StringId<Qualification> id)
            => await _ctx.Qualifications.FirstOrDefaultAsync(q => q.Id.Equals(id));

        public async Task<List<Qualification>> GetByIdsAsync(IEnumerable<StringId<Qualification>> ids)
        {
            var set = ids.ToHashSet();
            return await _ctx.Qualifications.Where(q => set.Contains(q.Id)).ToListAsync();
        }

        public async Task<Qualification?> GetByDescriptionAsync(string description)
            => await _ctx.Qualifications.FirstOrDefaultAsync(q => q.Description == description);

        public async Task<bool> ExistsByDescriptionAsync(string description)
            => await _ctx.Qualifications.AnyAsync(q => q.Description == description);

        public async Task AddAsync(Qualification qualification)
            => await _ctx.Qualifications.AddAsync(qualification);

        public void Remove(Qualification qualification)
            => _ctx.Qualifications.Remove(qualification);
    }
}