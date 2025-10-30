namespace APBA_PortManagementAPI.Backend.Domain.Shared
{
    /// <summary>
    /// Generic repository interface for domain entities.
    /// Provides basic CRUD-like operations using asynchronous methods.
    /// </summary>
    /// <typeparam name="TEntity">The type of the entity being managed.</typeparam>
    /// <typeparam name="TEntityId">The type of the entity's unique identifier.</typeparam>
    public interface IRepository<TEntity, TEntityId>
    {
        /// <summary>
        /// Gets all entities from the repository.
        /// </summary>
        /// <returns>A list of all entities.</returns>
        Task<List<TEntity>> GetAllAsync();

        /// <summary>
        /// Gets an entity by its unique identifier.
        /// </summary>
        /// <param name="id">The unique identifier of the entity.</param>
        /// <returns>The entity if found; otherwise, null.</returns>
        Task<TEntity?> GetByIdAsync(TEntityId id);

        /// <summary>
        /// Gets multiple entities by a list of identifiers.
        /// </summary>
        /// <param name="ids">The list of entity identifiers.</param>
        /// <returns>A list of entities that match the given identifiers.</returns>
        Task<List<TEntity>> GetByIdsAsync(List<TEntityId> ids);

        /// <summary>
        /// Adds a new entity to the repository.
        /// </summary>
        /// <param name="obj">The entity to add.</param>
        /// <returns>The added entity (with any database-generated fields).</returns>
        Task<TEntity> AddAsync(TEntity obj);

        /// <summary>
        /// Removes an entity from the repository.
        /// </summary>
        /// <param name="obj">The entity to remove.</param>
        void Remove(TEntity obj);
        
        /// <summary>
        /// Attaches an existing vessel type entity to the current context for tracking.
        /// </summary>
        /// <param name="entity">The entity to attach.</param>
        /// <returns>The attached entity.</returns>
        public void Attach(TEntity entity);
    }
}