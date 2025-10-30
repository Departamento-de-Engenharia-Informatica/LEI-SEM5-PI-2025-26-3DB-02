using System.Collections.Generic;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Repository contract for accessing and managing <see cref="Resource"/> aggregates.
    /// Follows the shared repository pattern and uses <see cref="StringId{T}"/> as the strongly-typed key.
    /// </summary>
    public interface IResourceRepository : IRepository<Resource, StringId<Resource>>
    {
        /// <summary>
        /// Retrieves all resources (read-only), including related qualifications.
        /// </summary>
        /// <returns>A list of <see cref="Resource"/> entities.</returns>
        new Task<List<Resource>> GetAllAsync();

        /// <summary>
        /// Retrieves a resource by its strongly-typed identifier.
        /// </summary>
        /// <param name="id">The <see cref="StringId{Resource}"/> of the resource.</param>
        /// <returns>
        /// The matching <see cref="Resource"/> if found; otherwise, <c>null</c>.
        /// </returns>
        new Task<Resource?> GetByIdAsync(StringId<Resource> id);

        /// <summary>
        /// Adds a new resource to the context.
        /// Persist the change by committing the unit of work.
        /// </summary>
        /// <param name="entity">The resource to add.</param>
        /// <returns>The tracked <see cref="Resource"/> instance.</returns>
        new Task<Resource> AddAsync(Resource entity);

        /// <summary>
        /// Marks a resource for removal.
        /// Persist the change by committing the unit of work.
        /// </summary>
        /// <param name="entity">The resource to remove.</param>
        new void Remove(Resource entity);

        /// <summary>
        /// Attaches a detached resource so EF Core begins tracking it (useful for updates).
        /// </summary>
        /// <param name="entity">The resource to attach.</param>
        void Attach(Resource entity);
    }
}