using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Qualifications
{
    /// <summary>Repository abstraction for Qualification aggregate.</summary>
    public interface IQualificationRepository
    {
        Task<List<Qualification>> GetAllAsync();
        Task<Qualification?> GetByIdAsync(StringId<Qualification> id);
        Task<List<Qualification>> GetByIdsAsync(IEnumerable<StringId<Qualification>> ids);
        Task<Qualification?> GetByDescriptionAsync(string description);
        Task<bool> ExistsByDescriptionAsync(string description);
        Task AddAsync(Qualification qualification);
        void Remove(Qualification qualification);
    }
}