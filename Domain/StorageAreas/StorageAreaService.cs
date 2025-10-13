using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.StorageAreas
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
        private readonly IUnitOfWork _unitOfWork;

        /// <summary>
        /// Initializes a new instance of the <see cref="StorageAreaService"/> class.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work for transactional commits.</param>
        /// <param name="storageAreaRepository">Repository for managing <see cref="StorageArea"/> entities.</param>
        public StorageAreaService(IUnitOfWork unitOfWork, IStorageAreaRepository storageAreaRepository)
        {
            _unitOfWork = unitOfWork;
            _storageAreaRepository = storageAreaRepository;
        }

        /// <summary>
        /// Retrieves all storage areas.
        /// </summary>
        public async Task<List<StorageAreaDto>> GetAllAsync()
        {
            var list = await _storageAreaRepository.GetAllAsync();

            return list.ConvertAll(a => new StorageAreaDto(
                a.Id.ToString(),
                a.Type,
                a.MaximumCapacity.Capacity,
                a.CurrentOccupancy.Capacity,
                a.Location.TerminalName,
                a.Location.BerthCode,
                a.ComplementaryInformation
            ));
        }

        /// <summary>
        /// Retrieves a storage area by its unique identifier.
        /// </summary>
        public async Task<StorageAreaDto?> GetByIdAsync(StringId<StorageArea> id)
        {
            var area = await _storageAreaRepository.GetByIdAsync(id);
            if (area == null) return null;

            return new StorageAreaDto(
                area.Id.ToString(),
                area.Type,
                area.MaximumCapacity.Capacity,
                area.CurrentOccupancy.Capacity,
                area.Location.TerminalName,
                area.Location.BerthCode,
                area.ComplementaryInformation
            );
        }

        /// <summary>
        /// Adds a new storage area based on the provided DTO.
        /// </summary>
        public async Task<StorageAreaDto> AddAsync(CreatingStorageAreaDto dto)
        {
            var areaId = new StringId<StorageArea>(dto.Id);
            var existing = await _storageAreaRepository.GetByIdAsync(areaId);
            if (existing != null)
                throw new InvalidOperationException("Storage area with this ID already exists.");

            var area = StorageArea.Create(
                dto.Id,
                dto.Type,
                new TeuCapacity(dto.MaximumCapacity),
                new TeuCapacity(dto.CurrentOccupancy),
                new Location(dto.Terminal, dto.Berth),
                dto.ComplementaryInformation
            );

            await _storageAreaRepository.AddAsync(area);
            await _unitOfWork.CommitAsync();

            return new StorageAreaDto(
                area.Id.ToString(),
                area.Type,
                area.MaximumCapacity.Capacity,
                area.CurrentOccupancy.Capacity,
                area.Location.TerminalName,
                area.Location.BerthCode,
                area.ComplementaryInformation
            );
        }

        /// <summary>
        /// Updates an existing storage area.
        /// </summary>
        public async Task<StorageAreaDto?> UpdateAsync(StorageAreaDto dto)
        {
            var id = new StringId<StorageArea>(dto.Id);
            var area = await _storageAreaRepository.GetByIdAsync(id);
            if (area == null) return null;

            _storageAreaRepository.Attach(area);
            
            area.UpdateType(dto.Type);
            area.UpdateMaximumCapacity(new TeuCapacity(dto.MaximumCapacity));
            area.UpdateOccupancy(new TeuCapacity(dto.CurrentOccupancy));
            area.UpdateLocation(new Location(dto.Terminal, dto.Berth));
            area.UpdateComplementaryInformation(dto.ComplementaryInformation);

            await _unitOfWork.CommitAsync();

            return new StorageAreaDto(
                area.Id.ToString(),
                area.Type,
                area.MaximumCapacity.Capacity,
                area.CurrentOccupancy.Capacity,
                area.Location.TerminalName,
                area.Location.BerthCode,
                area.ComplementaryInformation
            );
        }

        /// <summary>
        /// Deletes a storage area by its unique identifier.
        /// </summary>
        public async Task<StorageAreaDto?> DeleteAsync(StringId<StorageArea> id)
        {
            var area = await _storageAreaRepository.GetByIdAsync(id);
            if (area == null) return null;

            _storageAreaRepository.Remove(area);
            await _unitOfWork.CommitAsync();

            return new StorageAreaDto(
                area.Id.ToString(),
                area.Type,
                area.MaximumCapacity.Capacity,
                area.CurrentOccupancy.Capacity,
                area.Location.TerminalName,
                area.Location.BerthCode,
                area.ComplementaryInformation
            );
        }
    }
}
