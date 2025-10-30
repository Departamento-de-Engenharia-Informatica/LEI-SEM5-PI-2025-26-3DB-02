using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.StorageAreas
{
    /// <summary>
    /// Application service responsible for managing storage area operations.
    /// </summary>
    /// <remarks>
    /// Handles high-level coordination between repositories, ensuring that
    /// storage areas are properly created, retrieved, updated, and deleted.
    /// </remarks>
    public class StorageAreaService
    {
        private readonly IStorageAreaRepository _storageAreaRepository;
        private readonly IDockRepository _dockRepository;
        private readonly IUnitOfWork _unitOfWork;

        /// <summary>
        /// Initializes a new instance of the <see cref="StorageAreaService"/> class.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work for transactional commits.</param>
        /// <param name="storageAreaRepository">Repository for managing <see cref="StorageArea"/> entities.</param>
        /// <param name="dockRepository">Repository for managing <see cref="Dock"/> entities.</param>
        public StorageAreaService(IUnitOfWork unitOfWork, IStorageAreaRepository storageAreaRepository, 
            IDockRepository dockRepository)
        {
            _unitOfWork = unitOfWork;
            _storageAreaRepository = storageAreaRepository;
            _dockRepository = dockRepository;
        }

        /// <summary>
        /// Retrieves all storage areas.
        /// </summary>
        public async Task<List<StorageAreaDto>> GetAllAsync()
            => (await _storageAreaRepository.GetAllAsync()).ToDtoList();
        

        /// <summary>
        /// Retrieves a storage area by its unique identifier.
        /// </summary>
        public async Task<StorageAreaDto?> GetByIdAsync(StringId<StorageArea> id)
            => (await _storageAreaRepository.GetByIdAsync(id))?.ToDto();

        /// <summary>
        /// Adds a new storage area based on the provided DTO.
        /// </summary>
        public async Task<StorageAreaDto> AddAsync(CreatingStorageAreaDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);
            
            var areaId = new StringId<StorageArea>(dto.Id);
            var existing = await _storageAreaRepository.GetByIdAsync(areaId);
            if (existing != null)
                throw new InvalidOperationException($"Storage area '{dto.Id}' already exists.");

            var area = dto.FromCreatingDto();

            if (dto.Docks is not null)
            {
                foreach (var dock in dto.Docks.Distinct()) 
                {
                    var dockId = new StringId<Dock>(dock.Id);
                    var dck = await _dockRepository.GetDockIdAsync(dockId);
                    if (dck is null)
                        throw new InvalidOperationException($"Dock '{dock.Id}' not found.");

                    area.AddDock(dck);
                }
            }
            
            await _storageAreaRepository.AddAsync(area);
            await _unitOfWork.CommitAsync();

            return area.ToDto();
        }

        /// <summary>
        /// Updates an existing storage area.
        /// </summary>
        public async Task<StorageAreaDto?> UpdateAsync(StorageAreaDto dto)
        {
            var id = new StringId<StorageArea>(dto.Id);
            var area = await _storageAreaRepository.GetByIdAsync(id);
            if (area is null) return null;
            
            _storageAreaRepository.Attach(area);
            await area.UpdateAsync(dto, _dockRepository);
            await _unitOfWork.CommitAsync();

            return area.ToDto();
        }

        /// <summary>
        /// Deletes a storage area by its unique identifier.
        /// </summary>
        public async Task<StorageAreaDto?> DeleteAsync(StringId<StorageArea> id)
        {
            var area = await _storageAreaRepository.GetByIdAsync(id);
            if (area is null) return null;

            _storageAreaRepository.Remove(area);
            await _unitOfWork.CommitAsync();

            return area.ToDto();
        }
    }
}
