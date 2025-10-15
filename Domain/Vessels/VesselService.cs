using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Application service responsible for managing vessel creation and retrieval operations.
    /// </summary>
    /// <remarks>
    /// Handles high-level coordination between repositories, ensuring that a vessel and its type
    /// are properly created and persisted within the domain.
    /// </remarks>
    public class VesselService
    {
        private readonly IVesselRepository _vesselRepository;
        private readonly IVesselTypeRepository _vesselTypeRepository;
        private readonly IUnitOfWork _unitOfWork;
        
        /// <summary>
        /// Initializes a new instance of the <see cref="VesselService"/> class.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work for transactional commits.</param>
        /// <param name="vesselRepository">Repository for managing <see cref="Vessel"/> entities.</param>
        /// <param name="vesselTypeRepository">Repository for managing <see cref="VesselType"/> entities.</param>
        public VesselService(IUnitOfWork unitOfWork, IVesselRepository vesselRepository, IVesselTypeRepository vesselTypeRepository)
        {
            _unitOfWork = unitOfWork;
            _vesselRepository = vesselRepository;
            _vesselTypeRepository = vesselTypeRepository;
        }
        
        /// <summary>
        /// Retrieves all vessel types.
        /// </summary>
        public async Task<List<VesselDto>> GetAllAsync()
        {
            var list = await _vesselRepository.GetAllAsync();
            return list.ToDtoList();
        }

        public async Task<VesselDto?> GetByIdAsync(Imo imo)
        {
            var vessel = await _vesselRepository.GetByIdWithTypeAsync(imo);
            if (vessel == null) return null;

            return new VesselDto(
                vessel.Id,
                vessel.Name,
                vessel.Description,
                vessel.VesselType
            );
        }

        public async Task<VesselDto> AddAsync(CreatingVesselDto dto)
        {

            // Fetch the existing VesselType from the repository
            var vesselType = await _vesselTypeRepository.GetByIdAsync(new Name(dto.VesselType.Id.FirstName, dto.VesselType.Id.LastName));
            if (vesselType == null)
                throw new ArgumentException($"VesselType with ID '{dto.VesselType}' does not exist.");

            // Create the Vessel entity
            var vessel = new Vessel(
                dto.Id,
                dto.Name,
                dto.Description,
                vesselType
            );

            // Save to repository
            await _vesselRepository.AddAsync(vessel);
            await _unitOfWork.CommitAsync();

            // Return DTO
            return new VesselDto(
                vessel.Id,
                vessel.Name,
                vessel.Description,
                vessel.VesselType
            );
        }


        public async Task<VesselDto?> UpdateAsync(VesselDto dto)
        {
            var vessel = await _vesselRepository.GetByIdAsync(dto.Id.AsString());
            if (vessel == null) return null;

            // Check or create VesselType
            var vesselTypeId = new Name(dto.VesselType.Id.FirstName, dto.VesselType.Id.LastName);
            var vesselType = await _vesselTypeRepository.GetByIdAsync(vesselTypeId);
            if (vesselType == null)
            {
                vesselType = VesselType.Create(
                    vesselTypeId,
                    dto.VesselType.Description,
                    new VesselDimension(dto.VesselType.Dimension.Length, dto.VesselType.Dimension.Width, dto.VesselType.Dimension.Height),
                    new TeuCapacity(dto.VesselType.MaxCapacity.Capacity)
                );
                await _vesselTypeRepository.AddAsync(vesselType);
            }

            vessel.ChangeName(dto.Name);
            vessel.ChangeDescription(dto.Description);
            vessel.ChangeVesselType(vesselType);

            await _unitOfWork.CommitAsync();

            return new VesselDto(
                vessel.Id,
                vessel.Name,
                vessel.Description,
                vessel.VesselType
            );
        }
    }
}