using System.Collections.Generic;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;          // IUnitOfWork, StringId<T>

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Application service for Resource CRUD operations orchestrating Repository + UnitOfWork.
    /// Aligned with the pattern used in DockService and others.
    /// </summary>
    public class ResourceService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IResourceRepository _repository;

        /// <summary>
        /// Creates a new <see cref="ResourceService"/>.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work to commit transactions.</param>
        /// <param name="repository">Resource repository abstraction.</param>
        public ResourceService(IUnitOfWork unitOfWork, IResourceRepository repository)
        {
            _unitOfWork = unitOfWork ?? throw new System.ArgumentNullException(nameof(unitOfWork));
            _repository = repository ?? throw new System.ArgumentNullException(nameof(repository));
        }

        /// <summary>
        /// Retrieves all resources as DTOs.
        /// </summary>
        public async Task<List<ResourceDto>> GetAllAsync()
            => (await _repository.GetAllAsync()).ToDtoList();

        /// <summary>
        /// Retrieves a single resource by its strong-typed identifier.
        /// </summary>
        public async Task<ResourceDto?> GetByIdAsync(StringId<Resource> id)
            => (await _repository.GetByIdAsync(id))?.ToDto();

        /// <summary>
        /// Registers a new resource from a creating DTO.
        /// </summary>
        public async Task<ResourceDto> AddAsync(CreatingResourceDto dto)
        {
            if (dto is null) throw new System.ArgumentNullException(nameof(dto));

            // Let the domain enforce invariants.
            var resource = dto.FromCreatingDto();

            await _repository.AddAsync(resource);
            await _unitOfWork.CommitAsync();

            return resource.ToDto();
        }

        /// <summary>
        /// Updates an existing resource (type/quantity). Returns null if not found.
        /// </summary>
        public async Task<ResourceDto?> UpdateAsync(StringId<Resource> id, ResourceDto dto)
        {
            if (dto is null) throw new System.ArgumentNullException(nameof(dto));

            var resource = await _repository.GetByIdAsync(id);
            if (resource is null) return null;

            // Track and apply changes through the domain method to keep invariants.
            _repository.Attach(resource);
            resource.Update(dto.Type, dto.Quantity);

            await _unitOfWork.CommitAsync();
            return resource.ToDto();
        }

        /// <summary>
        /// Deletes a resource by id. Returns the deleted DTO, or null if not found.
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
