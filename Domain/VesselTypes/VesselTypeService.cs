using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselTypes
{
    /// <summary>
    /// Application service responsible for managing vessel type creation and retrieval operations.
    /// </summary>
    /// <remarks>
    /// Handles high-level coordination between repositories, ensuring that vessel types
    /// are properly created, updated, and persisted within the domain.
    /// </remarks>
    public class VesselTypeService
    {
        private readonly IVesselTypeRepository _vesselTypeRepository;
        private readonly IUnitOfWork _unitOfWork;

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselTypeService"/> class.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work for transactional commits.</param>
        /// <param name="vesselTypeRepository">Repository for managing <see cref="VesselType"/> entities.</param>
        public VesselTypeService(IUnitOfWork unitOfWork, IVesselTypeRepository vesselTypeRepository)
        {
            _unitOfWork = unitOfWork;
            _vesselTypeRepository = vesselTypeRepository;
        }

        /// <summary>
        /// Retrieves all vessel types.
        /// </summary>
        public async Task<List<VesselTypeDto>> GetAllAsync()
        {
            var list = await _vesselTypeRepository.GetAllAsync();

            return list.ConvertAll(v => new VesselTypeDto(
                v.Id,
                v.Description,
                v.Dimension,
                v.MaxCapacity
            ));
        }

        /// <summary>
        /// Retrieves a vessel type by its unique identifier.
        /// </summary>
        public async Task<VesselTypeDto?> GetByIdAsync(Name id)
        {
            var vesselType = await _vesselTypeRepository.GetByIdAsync(id);
            if (vesselType == null) return null;

            return new VesselTypeDto(
                vesselType.Id,
                vesselType.Description,
                vesselType.Dimension,
                vesselType.MaxCapacity
            );
        }
        
        /// <summary>
        /// Retrieves a vessel type by its description.
        /// </summary>
        public async Task<VesselTypeDto?> GetByDescriptionAsync(string description)
        {
            var desc = description.Trim();
            var vesselType = await _vesselTypeRepository.GetByDescriptionAsync(desc);
            if (vesselType is null) return null;

            return new VesselTypeDto(
                vesselType.Id,
                vesselType.Description,
                vesselType.Dimension,
                vesselType.MaxCapacity
            );
        }

        /// <summary>
        /// Adds a new vessel type based on the provided DTO.
        /// </summary>
        public async Task<VesselTypeDto> AddAsync(CreatingVesselTypeDto dto)
        {
            var existing = await _vesselTypeRepository.GetByIdAsync(dto.Id);

            if (existing != null)
                throw new InvalidOperationException("Vessel type with this name already exists.");

            var vesselType = VesselType.Create(
                dto.Id,
                dto.Description,
                dto.Dimension,
                dto.MaxCapacity
            );

            await _vesselTypeRepository.AddAsync(vesselType);
            await _unitOfWork.CommitAsync();

            return new VesselTypeDto(
                vesselType.Id,
                vesselType.Description,
                vesselType.Dimension,
                vesselType.MaxCapacity
            );
        }

        /// <summary>
        /// Updates an existing vessel type.
        /// </summary>
        public async Task<VesselTypeDto?> UpdateAsync(VesselTypeDto dto)
        {
            var vesselType = await _vesselTypeRepository.GetByIdAsync(dto.Id);
            if (vesselType == null) return null;
            
            _vesselTypeRepository.Attach(vesselType);

            vesselType.UpdateDescription(dto.Description);
            vesselType.UpdateDimension(dto.Dimension);
            vesselType.UpdateMaxCapacity(dto.MaxCapacity);

            await _unitOfWork.CommitAsync();

            return new VesselTypeDto(
                vesselType.Id,
                vesselType.Description,
                vesselType.Dimension,
                vesselType.MaxCapacity
            );
        }
        
        /// <summary>
        /// Deletes a vessel type by its unique identifier.
        /// </summary>
        public async Task<VesselTypeDto> DeleteAsync(Name name)
        {
            var id = new Name(name.FirstName, name.LastName);
            var vesselType = await _vesselTypeRepository.GetByIdAsync(id); 
            if (vesselType == null) return null;   
            
            _vesselTypeRepository.Remove(vesselType);
            await _unitOfWork.CommitAsync();

            return new VesselTypeDto(
                vesselType.Id,
                vesselType.Description,
                vesselType.Dimension,
                vesselType.MaxCapacity
            );
        }
    }
}
