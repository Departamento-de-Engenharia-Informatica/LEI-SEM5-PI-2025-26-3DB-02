using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.VesselTypes
{
    /// <summary>
    /// Application service responsible for managing vessel type creation and retrieval operations.
    /// </summary>
    public class VesselTypeService
    {
        private readonly IVesselTypeRepository _vesselTypeRepository;
        private readonly IUnitOfWork _unitOfWork;

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselTypeService"/> class.
        /// </summary>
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
            return list.ToDtoList();
        }

        /// <summary>
        /// Retrieves a vessel type by its unique identifier.
        /// </summary>
        public async Task<VesselTypeDto?> GetByIdAsync(Name id)
        {
            var vesselType = await _vesselTypeRepository.GetByIdAsync(id);
            return vesselType?.ToDto();
        }

        /// <summary>
        /// Retrieves a vessel type by its description.
        /// </summary>
        public async Task<VesselTypeDto?> GetByDescriptionAsync(string description)
        {
            var desc = description.Trim();
            var vesselType = await _vesselTypeRepository.GetByDescriptionAsync(desc);
            return vesselType?.ToDto();
        }

        /// <summary>
        /// Adds a new vessel type based on the provided DTO.
        /// </summary>
        public async Task<VesselTypeDto> AddAsync(CreatingVesselTypeDto dto)
        {
            var existing = await _vesselTypeRepository.GetByIdAsync(dto.Id);
            if (existing != null)
                throw new InvalidOperationException("Vessel type with this name already exists.");

            var vesselType = dto.FromCreatingDto();
            await _vesselTypeRepository.AddAsync(vesselType);
            await _unitOfWork.CommitAsync();

            return vesselType.ToDto();
        }

        /// <summary>
        /// Updates an existing vessel type.
        /// </summary>
        public async Task<VesselTypeDto?> UpdateAsync(VesselTypeDto dto)
        {
            var vesselType = await _vesselTypeRepository.GetByIdAsync(dto.Id);
            if (vesselType == null) return null;

            _vesselTypeRepository.Attach(vesselType);
            vesselType.Update(dto);
            await _unitOfWork.CommitAsync();

            return vesselType.ToDto();
        }

        /// <summary>
        /// Deletes a vessel type by its unique identifier.
        /// </summary>
        public async Task<VesselTypeDto?> DeleteAsync(Name name)
        {
            var vesselType = await _vesselTypeRepository.GetByIdAsync(name);
            if (vesselType == null) return null;

            _vesselTypeRepository.Remove(vesselType);
            await _unitOfWork.CommitAsync();

            return vesselType.ToDto();
        }
    }
}
