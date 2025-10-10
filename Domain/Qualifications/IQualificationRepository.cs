using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Qualifications
{

    public interface IQualificationRepository
    {
        /// <summary>
        /// Retrieves all qualifications.
        /// </summary>
        /// <returns>A list of all Qualification entities.</returns>
        Task<List<Qualification>> GetAllAsync();

        /// <summary>
        /// Retrieves a qualification by its strongly-typed ID.
        /// </summary>
        /// <param name="id">The ID of the qualification.</param>
        /// <returns>The qualification entity or null if not found.</returns>
        Task<Qualification?> GetByIdAsync(StringId<Qualification> id);

        /// <summary>
        /// Adds a new qualification to the repository.
        /// </summary>
        /// <param name="qualification">The qualification entity to add.</param>
        Task AddAsync(Qualification qualification);

        /// <summary>
        /// Removes a qualification from the repository.
        /// </summary>
        /// <param name="qualification">The qualification entity to remove.</param>
        void Remove(Qualification qualification);
    }

}