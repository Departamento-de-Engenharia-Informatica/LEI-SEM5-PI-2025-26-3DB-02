using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Defines the contract for a repository that manages <see cref="Resource"/> aggregates.
    /// <para>
    /// This interface follows the Repository pattern, providing an abstraction layer between
    /// the domain model and the underlying data persistence mechanism.
    /// </para>
    /// <para>
    /// It extends <see cref="IRepository{TEntity, TEntityId}"/> with <see cref="Resource"/> as
    /// the aggregate root and <see cref="StringId{Resource}"/> as its strongly typed identifier.
    /// </para>
    /// </summary>
    public interface IResourceRepository : IRepository<Resource, StringId<Resource>>
    {
        /// <summary>
        /// Asynchronously retrieves all <see cref="Resource"/> entities from the data store.
        /// <para>
        /// This method returns the complete list of resources without tracking changes,
        /// ensuring efficient read-only access.
        /// </para>
        /// </summary>
        /// <returns>
        /// A <see cref="Task{TResult}"/> representing the asynchronous operation, 
        /// with a result containing a list of all <see cref="Resource"/> instances.
        /// </returns>
        new Task<List<Resource>> GetAllAsync();

        /// <summary>
        /// Asynchronously retrieves a single <see cref="Resource"/> entity by its unique identifier.
        /// </summary>
        /// <param name="id">
        /// The strongly typed identifier (<see cref="StringId{Resource}"/>) of the resource to retrieve.
        /// </param>
        /// <returns>
        /// A <see cref="Task{TResult}"/> representing the asynchronous operation,
        /// with a result containing the matching <see cref="Resource"/> instance,
        /// or <c>null</c> if no entity with the given ID exists.
        /// </returns>
        new Task<Resource?> GetByIdAsync(StringId<Resource> id);

        /// <summary>
        /// Asynchronously adds a new <see cref="Resource"/> entity to the data store.
        /// <para>
        /// The entity is tracked by the persistence context but not yet persisted until 
        /// <c>UnitOfWork.Commit()</c> or <c>SaveChangesAsync()</c> is called.
        /// </para>
        /// </summary>
        /// <param name="entity">The <see cref="Resource"/> instance to add.</param>
        /// <returns>
        /// A <see cref="Task{TResult}"/> representing the asynchronous operation,
        /// with a result containing the added <see cref="Resource"/> entity.
        /// </returns>
        new Task<Resource> AddAsync(Resource entity);

        /// <summary>
        /// Removes a <see cref="Resource"/> entity from the persistence context.
        /// <para>
        /// The entity will be marked for deletion and physically removed upon 
        /// the next database commit.
        /// </para>
        /// </summary>
        /// <param name="entity">The <see cref="Resource"/> instance to remove.</param>
        new void Remove(Resource entity);

        /// <summary>
        /// Attaches an existing <see cref="Resource"/> entity to the current
        /// persistence context so that EF Core begins tracking its changes.
        /// <para>
        /// Useful when working with detached entities that need to be updated.
        /// </para>
        /// </summary>
        /// <param name="entity">The <see cref="Resource"/> instance to attach.</param>
        void Attach(Resource entity);
    }
}
