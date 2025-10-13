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
                v.Id.FirstName,
                v.Id.LastName,
                v.Id.ToString(),
                v.Description,
                v.Dimension.Length,
                v.Dimension.Width,
                v.Dimension.Height,
                v.MaxCapacity.Capacity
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
                vesselType.Id.FirstName,
                vesselType.Id.LastName,
                vesselType.Id.ToString(),
                vesselType.Description,
                vesselType.Dimension.Length,
                vesselType.Dimension.Width,
                vesselType.Dimension.Height,
                vesselType.MaxCapacity.Capacity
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
                vesselType.Id.FirstName,
                vesselType.Id.LastName,
                vesselType.Id.ToString(),
                vesselType.Description,
                vesselType.Dimension.Length,
                vesselType.Dimension.Width,
                vesselType.Dimension.Height,
                vesselType.MaxCapacity.Capacity
            );
        }

        /// <summary>
        /// Adds a new vessel type based on the provided DTO.
        /// </summary>
        public async Task<VesselTypeDto> AddAsync(CreatingVesselTypeDto dto)
        {
            var vesselTypeId = new Name(dto.FirstName, dto.LastName);
            var existing = await _vesselTypeRepository.GetByIdAsync(vesselTypeId);

            if (existing != null)
                throw new InvalidOperationException("Vessel type with this name already exists.");

            var vesselType = VesselType.Create(
                vesselTypeId,
                dto.Description,
                new VesselDimension(dto.Length, dto.Width, dto.Height),
                new TeuCapacity(dto.MaxCapacity)
            );

            await _vesselTypeRepository.AddAsync(vesselType);
            await _unitOfWork.CommitAsync();

            return new VesselTypeDto(
                vesselType.Id.FirstName,
                vesselType.Id.LastName,
                vesselType.Id.ToString(),
                vesselType.Description,
                vesselType.Dimension.Length,
                vesselType.Dimension.Width,
                vesselType.Dimension.Height,
                vesselType.MaxCapacity.Capacity
            );
        }

        /// <summary>
        /// Updates an existing vessel type.
        /// </summary>
        public async Task<VesselTypeDto?> UpdateAsync(VesselTypeDto dto)
        {
            var vesselType = await _vesselTypeRepository.GetByIdAsync(new Name(dto.FirstName, dto.LastName));
            if (vesselType == null) return null;
            
            _vesselTypeRepository.Attach(vesselType);

            vesselType.UpdateDescription(dto.Description);
            vesselType.UpdateDimension(new VesselDimension(dto.Length, dto.Width, dto.Height));
            vesselType.UpdateMaxCapacity(new TeuCapacity((int)dto.MaxCapacity));

            await _unitOfWork.CommitAsync();

            return new VesselTypeDto(
                vesselType.Id.FirstName,
                vesselType.Id.LastName,
                vesselType.Id.ToString(),
                vesselType.Description,
                vesselType.Dimension.Length,
                vesselType.Dimension.Width,
                vesselType.Dimension.Height,
                vesselType.MaxCapacity.Capacity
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
                vesselType.Id.FirstName,
                vesselType.Id.LastName,
                vesselType.Id.ToString(),
                vesselType.Description,
                vesselType.Dimension.Length,
                vesselType.Dimension.Width,
                vesselType.Dimension.Height,
                vesselType.MaxCapacity.Capacity
            );
        }
    }
}
