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

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselService"/> class.
        /// </summary>
        /// <param name="vesselRepository">Repository for managing <see cref="Vessel"/> entities.</param>
        /// <param name="vesselTypeRepository">Repository for managing <see cref="VesselType"/> entities.</param>
        public VesselService(IVesselRepository vesselRepository, IVesselTypeRepository vesselTypeRepository)
        {
            _vesselRepository = vesselRepository;
            _vesselTypeRepository = vesselTypeRepository;
        }

        /// <summary>
        /// Creates a new vessel and, if necessary, creates its vessel type as well.
        /// </summary>
        /// <param name="imo">The IMO number uniquely identifying the vessel.</param>
        /// <param name="vesselName">The vessel’s name.</param>
        /// <param name="description">A brief description of the vessel.</param>
        /// <param name="vesselTypeDto">The vessel type data used to create or retrieve the type.</param>
        /// <returns>
        /// A task that represents the asynchronous operation.  
        /// The task result contains the newly created <see cref="Vessel"/>.
        /// </returns>
        /// <remarks>
        /// If the vessel type already exists (matched by its <see cref="Name"/>), it is reused;  
        /// otherwise, a new type is created and stored before creating the vessel.
        /// </remarks>
        public async Task<Vessel> CreateVesselAsync(
            Imo imo,
            Name vesselName,
            string description,
            CreatingVesselTypeDto vesselTypeDto)
        {
            // Resolve VesselType by Name
            var vesselTypeId = new Name(vesselTypeDto.FirstName, vesselTypeDto.LastName);
            var existingType = await _vesselTypeRepository.GetByIdAsync(vesselTypeId);

            VesselType vesselType;
            if (existingType != null)
            {
                vesselType = existingType; // use tracked entity
            }
            else
            {
                var maxCapacity = new TeuCapacity(vesselTypeDto.MaxCapacity);
                vesselType = VesselType.Create(
                    vesselTypeId,
                    vesselTypeDto.Description,
                    new VesselDimension(vesselTypeDto.Length, vesselTypeDto.Width, vesselTypeDto.Height),
                    maxCapacity
                );

                await _vesselTypeRepository.AddAsync(vesselType); // persist new type
            }

            // Create Vessel with resolved VesselType
            var vessel = new Vessel(imo, vesselName, description, vesselType);

            // Persist Vessel
            return await _vesselRepository.AddAsync(vessel);
        }

        /// <summary>
        /// Retrieves a specific vessel by its IMO number.
        /// </summary>
        /// <param name="imo">The vessel’s IMO identifier.</param>
        /// <returns>
        /// A task representing the asynchronous operation, containing the <see cref="Vessel"/> if found; otherwise, <c>null</c>.
        /// </returns>
        public async Task<Vessel?> GetVesselByIdAsync(Imo imo)
        {
            return await _vesselRepository.GetByIdAsync(imo);
        }

        /// <summary>
        /// Retrieves all registered vessels.
        /// </summary>
        /// <returns>
        /// A task that represents the asynchronous operation.  
        /// The task result contains a list of all <see cref="Vessel"/> entities.
        /// </returns>
        public async Task<List<Vessel>> GetAllVesselsAsync()
        {
            return await _vesselRepository.GetAllAsync();
        }
    }
}