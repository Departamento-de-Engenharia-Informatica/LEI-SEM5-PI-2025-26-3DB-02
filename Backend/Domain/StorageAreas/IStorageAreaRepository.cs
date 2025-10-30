using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.StorageAreas
{
    /// <summary>
    /// Repository interface for managing <see cref="StorageArea"/> entities.
    /// </summary>
    /// <remarks>
    /// Defines the contract for interacting with the persistence layer
    /// for storage areas, including CRUD and batch retrieval operations.
    /// </remarks>
    public interface IStorageAreaRepository : IRepository<StorageArea, StringId<StorageArea>>
    {
        /// <summary>
        /// Retrieves all storage areas from the repository.
        /// </summary>
        /// <returns>A list of all <see cref="StorageArea"/> entities.</returns>
        new Task<List<StorageArea>> GetAllAsync();

        /// <summary>
        /// Retrieves a specific storage area by its unique identifier.
        /// </summary>
        /// <param name="id">The strongly-typed identifier of the storage area.</param>
        /// <returns>The matching <see cref="StorageArea"/> entity, or <c>null</c> if not found.</returns>
        new Task<StorageArea?> GetByIdAsync(StringId<StorageArea> id);

        /// <summary>
        /// Retrieves multiple storage areas matching the given list of identifiers.
        /// </summary>
        /// <param name="ids">A list of strongly-typed storage area identifiers.</param>
        /// <returns>A list of <see cref="StorageArea"/> entities that match the provided IDs.</returns>
        new Task<List<StorageArea>> GetByIdsAsync(List<StringId<StorageArea>> ids);

        /// <summary>
        /// Adds a new storage area entity to the repository.
        /// </summary>
        /// <param name="storageArea">The <see cref="StorageArea"/> entity to persist.</param>
        /// <returns>The persisted <see cref="StorageArea"/> entity instance.</returns>
        new Task<StorageArea> AddAsync(StorageArea storageArea);
    }
}