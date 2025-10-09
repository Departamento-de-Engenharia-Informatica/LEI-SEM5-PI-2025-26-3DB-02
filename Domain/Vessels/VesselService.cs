using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Services
{

    public class VesselService
    {
        private readonly IVesselRepository _vesselRepository;
        private readonly IVesselTypeRepository _vesselTypeRepository;

        public VesselService(IVesselRepository vesselRepository, IVesselTypeRepository vesselTypeRepository)
        {
            _vesselRepository = vesselRepository;
            _vesselTypeRepository = vesselTypeRepository;
        }

        /// <summary>
        /// Create a vessel, optionally creating its type if it doesn't exist.
        /// </summary>
        public async Task<Vessel> CreateVesselAsync(
            IMO imo,
            Name vesselName,
            string description,
            CreatingVesselTypeDto vesselTypeDto)
        {
            // 1️⃣ Resolve VesselType by Name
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

            // 2️⃣ Create Vessel with resolved VesselType
            var vessel = new Vessel(imo, vesselName, description, vesselType);

            // 3️⃣ Persist Vessel
            return await _vesselRepository.AddAsync(vessel);
        }

        /// <summary>
        /// Retrieve a vessel by IMO
        /// </summary>
        public async Task<Vessel?> GetVesselByIdAsync(IMO imo)
        {
            return await _vesselRepository.GetByIdAsync(imo);
        }

        /// <summary>
        /// Retrieve all vessels
        /// </summary>
        public async Task<List<Vessel>> GetAllVesselsAsync()
        {
            return await _vesselRepository.GetAllAsync();
        }
    }
}
