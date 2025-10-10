using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure.Vessels;
using Microsoft.EntityFrameworkCore;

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
        /// <param name="vesselRepository">Repository for managing <see cref="Vessel"/> entities.</param>
        /// <param name="vesselTypeRepository">Repository for managing <see cref="VesselType"/> entities.</param>
        public VesselService(IUnitOfWork unitOfWork, IVesselRepository vesselRepository, IVesselTypeRepository vesselTypeRepository)
        {
            _unitOfWork = unitOfWork;
            _vesselRepository = vesselRepository;
            _vesselTypeRepository = vesselTypeRepository;
        }

        public async Task<List<VesselDto>> GetAllAsync()
        {
            var list = await _vesselRepository.GetAllAsync();
            
            return list.ConvertAll(v => new VesselDto(
                int.Parse(v.Id.Value),
                v.Name.FirstName,
                v.Name.LastName,
                v.Description,
                v.VesselType
            ));
        }

        public async Task<VesselDto?> GetByIdAsync(Imo imo)
        {
            var vessel = await _vesselRepository.GetByIdWithTypeAsync(imo);
            if (vessel == null) return null;

            return new VesselDto(
                int.Parse(vessel.Id.Value),
                vessel.Name.FirstName,
                vessel.Name.LastName,
                vessel.Description,
                vessel.VesselType
            );
        }

        public async Task<VesselDto> AddAsync(CreatingVesselDto dto)
        {
            // Check or create VesselType
            var vesselTypeId = new Name(dto.VesselType.FirstName, dto.VesselType.LastName);
            var vesselType = await _vesselTypeRepository.GetByIdAsync(vesselTypeId);
            if (vesselType == null)
            {
                vesselType = VesselType.Create(
                    vesselTypeId,
                    dto.VesselType.Description,
                    new VesselDimension(dto.VesselType.Length, dto.VesselType.Width, dto.VesselType.Height),
                    new TeuCapacity(dto.VesselType.MaxCapacity)
                );
                await _vesselTypeRepository.AddAsync(vesselType);
            }
            
            Console.WriteLine("VesselType created/found:");
            Console.WriteLine($"ID: {vesselType.Id.FirstName} {vesselType.Id.LastName}");
            Console.WriteLine($"Description: {vesselType.Description}");
            Console.WriteLine($"Dimensions: L={vesselType.Dimension.Length}, W={vesselType.Dimension.Width}, H={vesselType.Dimension.Height}");
            Console.WriteLine($"MaxCapacity: {vesselType.MaxCapacity.Capacity}");

            var vessel = new Vessel(new Imo(dto.Imo), new Name(dto.FirstName, dto.LastName), dto.Description, vesselType);
            await _vesselRepository.AddAsync(vessel);
            await _unitOfWork.CommitAsync();

            return new VesselDto(
                int.Parse(vessel.Id.Value),
                vessel.Name.FirstName,
                vessel.Name.LastName,
                vessel.Description,
                vessel.VesselType
            );
        }

        public async Task<VesselDto?> UpdateAsync(VesselDto dto)
        {
            var vessel = await _vesselRepository.GetByIdAsync(dto.Imo.ToString());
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

            vessel.ChangeName(new Name(dto.FirstName, dto.LastName));
            vessel.ChangeDescription(dto.Description);
            vessel.ChangeVesselType(vesselType);

            await _unitOfWork.CommitAsync();

            return new VesselDto(
                int.Parse(vessel.Id.Value),
                vessel.Name.FirstName,
                vessel.Name.LastName,
                vessel.Description,
                vessel.VesselType
            );
        }
    }
}