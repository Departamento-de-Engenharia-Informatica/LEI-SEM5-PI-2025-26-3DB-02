using System.Collections.Generic;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Repository contract for managing <see cref="Resource"/> aggregates.
    /// Uses <see cref="StringId{T}"/> as strongly-typed identifier.
    /// Mirrors the same repository pattern used across the solution (e.g., DockRepository).
    /// </summary>
    public interface IResourceRepository : IRepository<Resource, StringId<Resource>>
    {
        /// <summary>
        /// Returns all resources (read-only), including related Qualifications.
        /// </summary>
        new Task<List<Resource>> GetAllAsync();

        /// <summary>
        /// Returns one resource by id or null if not found.
        /// </summary>
        new Task<Resource?> GetByIdAsync(StringId<Resource> id);

        /// <summary>
        /// Adds a new resource to the context (persist on UnitOfWork.Commit()).
        /// </summary>
        new Task<Resource> AddAsync(Resource entity);

        /// <summary>
        /// Marks a resource for deletion (persist on UnitOfWork.Commit()).
        /// </summary>
        new void Remove(Resource entity);

        /// <summary>
        /// Attaches a detached entity so EF Core starts tracking it (useful for updates).
        /// </summary>
        void Attach(Resource entity);
    }
}