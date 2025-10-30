using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.Repository;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.DTO;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Mappers;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Repository;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Service
{
    public class ShippingAgentRepService : IShippingAgentRepService
    {
        private readonly IShippingAgentRepRepository _repRepository;
        private readonly IShippingAgentOrgRepository _orgRepository;
        private readonly IUnitOfWork _unitOfWork;

        public ShippingAgentRepService(
            IUnitOfWork unitOfWork, 
            IShippingAgentRepRepository repRepository,
            IShippingAgentOrgRepository orgRepository)
        {
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _repRepository = repRepository ?? throw new ArgumentNullException(nameof(repRepository));
            _orgRepository = orgRepository ?? throw new ArgumentNullException(nameof(orgRepository));
        }

        // ------------------------------------------------------------------------
        // 🔹 Read Operations
        // ------------------------------------------------------------------------
        public async Task<List<ShippingAgentRepDto>> GetAllAsync() =>
            (await _repRepository.GetAllAsync()).ToDtoList();

        public async Task<ShippingAgentRepDto?> GetByIdAsync(CitizenId id) =>
            (await _repRepository.GetByIdAsync(id))?.ToDto();

        public async Task<List<ShippingAgentRepDto>> GetByOrgAsync(TaxNumber orgId) =>
            (await _repRepository.GetByOrgAsync(orgId)).ToDtoList();

        public async Task<List<ShippingAgentRepDto>> GetByNameAsync(string name) =>
            (await _repRepository.GetByNameAsync(name)).ToDtoList();

        // ------------------------------------------------------------------------
        // 🔹 Write Operations
        // ------------------------------------------------------------------------
        public async Task<ShippingAgentRepDto> AddAsync(CreateShippingAgentRepDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            // Check if representative already exists
            var existing = await _repRepository.GetByIdAsync(new CitizenId(dto.CitizenId));
            if (existing != null)
                throw new InvalidOperationException($"Representative '{dto.CitizenId}' already exists.");

            // Fetch the organization
            var org = await _orgRepository.GetByIdAsync(new TaxNumber(dto.Org));
            if (org == null)
                throw new InvalidOperationException($"Organization '{dto.Org}' not found.");

            var rep = dto.FromCreatingDto(org.Id);

            await _repRepository.AddAsync(rep);
            await _unitOfWork.CommitAsync();

            return rep.ToDto();
        }

        public async Task<ShippingAgentRepDto> AddAsyncWOrg(CreateShippingAgentRepDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            // Check if representative already exists
            var existing = await _repRepository.GetByIdAsync(new CitizenId(dto.CitizenId));
            if (existing != null)
                throw new InvalidOperationException($"Representative '{dto.CitizenId}' already exists.");

          
            var rep = dto.FromCreatingDto(new TaxNumber(dto.Org));

            await _repRepository.AddAsync(rep);
            await _unitOfWork.CommitAsync();

            return rep.ToDto();
        }
        
        public async Task<ShippingAgentRepDto?> UpdateAsync(ShippingAgentRepDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);
            
            var rep = await dto.ToDomainAsync(
                _repRepository,
                updateFields: true);
            
            if (rep == null) return null;
            
            
            await _unitOfWork.CommitAsync();


            return rep.ToDto();
        }

        public async Task<ShippingAgentRepDto?> DeleteAsync(CitizenId id)
        {
            var rep = await _repRepository.GetByIdAsync(id);
            if (rep == null) return null;
            var org = await _orgRepository.GetByIdAsync(rep.OrgTaxNumber);
            _repRepository.RemoveRep(rep);
            await _unitOfWork.CommitAsync();

            return rep.ToDto();
        }
    }
}
