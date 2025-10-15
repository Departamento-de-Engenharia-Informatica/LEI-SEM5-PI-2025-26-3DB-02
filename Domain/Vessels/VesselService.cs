using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Application service responsible for managing vessel creation, retrieval, and updates.
    /// </summary>
    public class VesselService
    {
        private readonly IVesselRepository _vesselRepository;
        private readonly IVesselTypeRepository _vesselTypeRepository;
        private readonly IUnitOfWork _unitOfWork;

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselService"/> class.
        /// </summary>
        public VesselService(
            IUnitOfWork unitOfWork,
            IVesselRepository vesselRepository,
            IVesselTypeRepository vesselTypeRepository)
        {
            _unitOfWork = unitOfWork;
            _vesselRepository = vesselRepository;
            _vesselTypeRepository = vesselTypeRepository;
        }

        // ------------------ Queries ------------------

        /// <summary>
        /// Retrieves all vessels.
        /// </summary>
        public async Task<List<VesselDto>> GetAllAsync()
        {
            var vessels = await _vesselRepository.GetAllAsync();
            return vessels.ToDtoList();
        }

        /// <summary>
        /// Retrieves a vessel by its IMO identifier.
        /// </summary>
        public async Task<VesselDto?> GetByIdAsync(Imo imo)
        {
            var vessel = await _vesselRepository.GetByIdWithTypeAsync(imo);
            return vessel?.ToDto();
        }

        // ------------------ Commands ------------------

        /// <summary>
        /// Creates a new Vessel based on a DTO and persists it.
        /// </summary>
        public async Task<VesselDto> AddAsync(CreatingVesselDto dto)
        {
            // Create domain vessel (mapper handles VesselType resolution)
            var vessel = await dto.FromCreatingDtoAsync(_vesselTypeRepository);

            await _vesselRepository.AddAsync(vessel);
            await _unitOfWork.CommitAsync();

            return vessel.ToDto();
        }

        /// <summary>
        /// Updates an existing Vessel entity based on the provided DTO.
        /// </summary>
        public async Task<VesselDto?> UpdateAsync(VesselDto dto)
        {
            // Retrieve and update vessel (mapper resolves VesselType if needed)
            var vessel = await dto.ToDomainAsync(
                _vesselRepository,
                _vesselTypeRepository,
                updateFields: true);

            // If vessel not found, return null
            if (vessel == null) return null;

            await _unitOfWork.CommitAsync();
            return vessel.ToDto();
        }
    }
}
