using System.Collections.Generic;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;   // IUnitOfWork, StringId<T>

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Application service for Resource CRUD operations.
    /// Orchestrates Repository + UnitOfWork and delegates invariants to the domain model.
    /// Mirrors the style used in DockService, VesselService, etc.
    /// </summary>
    public class ResourceService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IResourceRepository _repository;

        /// <summary>
        /// Creates a new <see cref="ResourceService"/>.
        /// </summary>
        /// <param name="unitOfWork">Transactional unit to persist changes atomically.</param>
        /// <param name="repository">Repository abstraction for <see cref="Resource"/>.</param>
        public ResourceService(IUnitOfWork unitOfWork, IResourceRepository repository)
        {
            _unitOfWork = unitOfWork ?? throw new System.ArgumentNullException(nameof(unitOfWork));
            _repository = repository ?? throw new System.ArgumentNullException(nameof(repository));
        }

        // ---------------------------------------------------------------------
        // Queries
        // ---------------------------------------------------------------------

        /// <summary>
        /// Retrieves all resources as read-model DTOs.
        /// </summary>
        public async Task<List<ResourceDto>> GetAllAsync()
            => (await _repository.GetAllAsync()).ToDtoList();

        /// <summary>
        /// Retrieves a single resource by its strong-typed identifier.
        /// Returns null if not found.
        /// </summary>
        public async Task<ResourceDto?> GetByIdAsync(StringId<Resource> id)
            => (await _repository.GetByIdAsync(id))?.ToDto();

        // ---------------------------------------------------------------------
        // Commands
        // ---------------------------------------------------------------------

        /// <summary>
        /// Registers a new resource using a Creating DTO.
        /// Invariants are enforced by the domain constructor/factory used inside the mapper.
        /// </summary>
        public async Task<ResourceDto> AddAsync(CreatingResourceDto dto)
        {
            if (dto is null) throw new System.ArgumentNullException(nameof(dto));

            // Mapper builds a proper Resource aggregate (parsing enums, building value-objects, etc.)
            var resource = dto.FromCreatingDto();

            await _repository.AddAsync(resource);
            await _unitOfWork.CommitAsync();

            return resource.ToDto();
        }

        /// <summary>
        /// Updates an existing resource.
        /// Returns null if the resource does not exist.
        /// </summary>
        /// <param name="id">Strong-typed id coming from the route.</param>
        /// <param name="dto">Resource DTO with the new state (Id should match route id at controller level).</param>
        public async Task<ResourceDto?> UpdateAsync(StringId<Resource> id, ResourceDto dto)
        {
            if (dto is null) throw new System.ArgumentNullException(nameof(dto));

            var resource = await _repository.GetByIdAsync(id);
            if (resource is null) return null;

            // Ensure EF tracks changes and let the mapper call the domain Update(..) to enforce invariants.
            _repository.Attach(resource);
            resource.Update(dto); // extension method in ResourceMapper (Update(this Resource r, ResourceDto dto))

            await _unitOfWork.CommitAsync();
            return resource.ToDto();
        }

        /// <summary>
        /// Deletes a resource by id.
        /// Returns the removed DTO, or null if not found.
        /// </summary>
        public async Task<ResourceDto?> DeleteAsync(StringId<Resource> id)
        {
            var resource = await _repository.GetByIdAsync(id);
            if (resource is null) return null;

            _repository.Remove(resource);
            await _unitOfWork.CommitAsync();

            return resource.ToDto();
        }
    }
}
