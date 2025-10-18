using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ShippingAgent.Mappers;
using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.Services
{
    public class ShippingAgentRepService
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
            var existing = await _repRepository.GetByIdAsync(dto.CitizenId);
            if (existing != null)
                throw new InvalidOperationException($"Representative '{dto.CitizenId}' already exists.");

            // Fetch the organization
            var org = await _orgRepository.GetByIdAsync(dto.Org.TaxNumber);
            if (org == null)
                throw new InvalidOperationException($"Organization '{dto.Org.TaxNumber}' not found.");

            var rep = dto.FromCreatingDto(org);

            await _repRepository.AddAsync(rep);
            await _unitOfWork.CommitAsync();
            org.AgentReps.Add(rep);

            return rep.ToDto();
        }

        public async Task<ShippingAgentRepDto?> UpdateAsync(ShippingAgentRepDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var rep = await dto.ToDomainAsync(_repRepository, _orgRepository, updateFields: true);
            if (rep == null) return null;

            await _unitOfWork.CommitAsync();
            return rep.ToDto();
        }

        public async Task<ShippingAgentRepDto?> DeleteAsync(CitizenId id)
        {
            var rep = await _repRepository.GetByIdAsync(id);
            if (rep == null) return null;
            var org = await _orgRepository.GetByIdAsync(rep.Org.Id);
            org.AgentReps.Remove(rep);
            _repRepository.RemoveRep(rep);
            await _unitOfWork.CommitAsync();

            return rep.ToDto();
        }
    }
}
