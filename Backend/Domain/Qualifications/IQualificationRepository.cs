using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.Qualifications
{
    /// <summary>
    /// Repository contract for accessing and managing <see cref="Qualification"/> aggregates.
    /// Provides query methods, existence checks, and basic persistence operations.
    /// </summary>
    public interface IQualificationRepository
    {
        /// <summary>
        /// Retrieves all qualifications.
        /// </summary>
        /// <returns>A list of all <see cref="Qualification"/> entities.</returns>
        Task<List<Qualification>> GetAllAsync();

        /// <summary>
        /// Retrieves a qualification by its strongly-typed identifier.
        /// </summary>
        /// <param name="id">The strongly-typed ID of the qualification.</param>
        /// <returns>
        /// The matching <see cref="Qualification"/> if found; otherwise, <c>null</c>.
        /// </returns>
        Task<Qualification?> GetByIdAsync(StringId<Qualification> id);
        
        /// <summary>
        /// Retrieves a qualification by its exact description.
        /// </summary>
        /// <param name="description">The description to search for.</param>
        /// <returns>
        /// The matching <see cref="Qualification"/> if found; otherwise, <c>null</c>.
        /// </returns>
        new Task<Qualification?> GetByDescriptionAsync(string description);

        /// <summary>
        /// Determines whether a qualification with the given description already exists.
        /// </summary>
        /// <param name="description">The description to check for duplicates.</param>
        /// <returns>
        /// <c>true</c> if a qualification with the same description exists; otherwise, <c>false</c>.
        /// </returns>
        Task<bool> ExistsByDescriptionAsync(string description);
        
        /// <summary>
        /// Adds a new qualification to the repository.
        /// </summary>
        /// <param name="qualification">The <see cref="Qualification"/> entity to add.</param>
        Task AddAsync(Qualification qualification);

        /// <summary>
        /// Removes an existing qualification from the repository.
        /// </summary>
        /// <param name="qualification">The <see cref="Qualification"/> entity to remove.</param>
        void Remove(Qualification qualification);
    }
}
