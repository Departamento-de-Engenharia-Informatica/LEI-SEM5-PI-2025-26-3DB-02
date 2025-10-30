using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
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
        private readonly IShippingAgentOrgRepository _shippingAgentOrgRepository;
        private readonly IUnitOfWork _unitOfWork;

        public VesselService(
            IUnitOfWork unitOfWork,
            IVesselRepository vesselRepository,
            IVesselTypeRepository vesselTypeRepository,
            IShippingAgentOrgRepository shippingAgentOrgRepository)
        {
            _unitOfWork = unitOfWork;
            _vesselRepository = vesselRepository;
            _vesselTypeRepository = vesselTypeRepository;
            _shippingAgentOrgRepository = shippingAgentOrgRepository;
        }

        // ------------------ Queries ------------------

        public async Task<List<VesselDto>> GetAllAsync()
        {
            var vessels = await _vesselRepository.GetAllAsync();
            return vessels.ToDtoList();
        }

        public async Task<VesselDto?> GetByIdAsync(Imo imo)
        {
            var vessel = await _vesselRepository.GetByIdAsync(imo);
            return vessel?.ToDto();
        }

        public async Task<VesselDto?> GetByNameAsync(Name name)
        {
            var vessel = await _vesselRepository.GetByNameAsync(name);
            return vessel?.ToDto();
        }

        public async Task<VesselDto> GetByOperatorAsync(Name operatorName)
        {
            var vessels = await _vesselRepository.GetByOperatorAsync(operatorName);
            return vessels.ToDto();
        }

        public async Task<List<VesselDto>> GetByVesselTypeAsync(Name Type)
        {
            var vesselType = await _vesselTypeRepository.GetByIdAsync(Type);
            var vessels = await _vesselRepository.GetByVesselTypeAsync(vesselType);
            return vessels.ToDtoList();
        }

        // ------------------ Commands ------------------

        public async Task<VesselDto> AddAsync(CreatingVesselDto dto)
        {
            var vessel = await dto.FromCreatingDtoAsync(_vesselTypeRepository, _shippingAgentOrgRepository);
            await _vesselRepository.AddAsync(vessel);
            await _unitOfWork.CommitAsync();
            return vessel.ToDto();
        }

        public async Task<VesselDto?> UpdateAsync(VesselDto dto)
        {
            if (dto == null) throw new ArgumentNullException(nameof(dto));

            var vessel = await _vesselRepository.GetByIdAsync(dto.Id);
            if (vessel == null) return null;

            _vesselRepository.Attach(vessel);

            await vessel.UpdateAsync(dto, _vesselTypeRepository, _shippingAgentOrgRepository);

            await _unitOfWork.CommitAsync();
            return vessel.ToDto();
        }


        public async Task<VesselDto?> UpdateOperatorAsync(Imo imo, Name newOperator)
        {
            if (newOperator == null) throw new ArgumentNullException(nameof(newOperator));

            var vessel = await _vesselRepository.GetByIdAsync(imo);
            if (vessel == null) return null;

            _vesselRepository.Attach(vessel);
            vessel.ChangeOperator(newOperator);

            await _unitOfWork.CommitAsync();
            return vessel.ToDto();
        }

        public async Task<VesselDto?> UpdateVesselTypeAsync(Imo imo, VesselType newType)
        {
            var vessel = await _vesselRepository.GetByIdAsync(imo);
            if (vessel == null) return null;

            _vesselRepository.Attach(vessel);

            var vesselType = await _vesselTypeRepository.GetByIdAsync(newType.Id);
            if (vesselType == null)
                throw new InvalidOperationException($"VesselType '{newType.Id}' not found.");

            vessel.ChangeVesselType(vesselType);

            await _unitOfWork.CommitAsync();
            return vessel.ToDto();
        }

        public async Task<VesselDto?> UpdateNameAsync(Imo imo, Name newName)
        {
            if (newName == null) throw new ArgumentNullException(nameof(newName));

            var vessel = await _vesselRepository.GetByIdAsync(imo);
            if (vessel == null) return null;

            _vesselRepository.Attach(vessel);
            vessel.ChangeName(newName);

            await _unitOfWork.CommitAsync();
            return vessel.ToDto();
        }

        public async Task<VesselDto?> UpdatePriorityAsync(Imo imo, VesselPriority newPriority)
        {
            var vessel = await _vesselRepository.GetByIdAsync(imo);
            if (vessel == null) return null;

            _vesselRepository.Attach(vessel);
            vessel.ChangePriority(newPriority);

            await _unitOfWork.CommitAsync();
            return vessel.ToDto();
        }
        
        /// <summary>
        /// Updates the owner (ShippingAgentOrg) of a specific vessel.
        /// </summary>
        /// <param name="imo">IMO number of the vessel.</param>
        /// <param name="newOwner">New ShippingAgentOrg to assign as owner.</param>
        /// <returns>The updated <see cref="VesselDto"/> or null if vessel not found.</returns>
        public async Task<VesselDto?> UpdateOwnerAsync(Imo imo, string newOwner)
        {
            if (newOwner == null) 
                throw new ArgumentNullException(nameof(newOwner), "New owner cannot be null.");

            // Retrieve the vessel by IMO
            var vessel = await _vesselRepository.GetByIdAsync(imo);
            if (vessel == null)
                throw new ArgumentNullException(nameof(imo), $"The vessel with IMO '{imo}' couldnt be found.");
            
            
            // Retrieve the ShippingAgentOrg by TaxNumber
            var shippingAgentOrg = await _shippingAgentOrgRepository.GetByIdAsync(new TaxNumber(newOwner));
            if (shippingAgentOrg == null)
                throw new ArgumentNullException(nameof(newOwner), $"The new owner with tax number'{newOwner}' couldnt be found.");
            
            // Attach for tracking
            _vesselRepository.Attach(vessel);

            // Update owner
            vessel.ChangeOwner(shippingAgentOrg);

            // Commit transaction
            await _unitOfWork.CommitAsync();

            // Return updated DTO
            return vessel.ToDto();
        }

        public async Task<VesselDto?> DeleteAsync(Imo imo)
        {
            var vessel = await _vesselRepository.GetByIdAsync(imo);
            if (vessel == null) return null;

            _vesselRepository.Remove(vessel);
            await _unitOfWork.CommitAsync();
            return vessel.ToDto();
        }

    }
}
