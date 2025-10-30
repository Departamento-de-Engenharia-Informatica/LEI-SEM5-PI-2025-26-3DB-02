using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ShippingAgent.Org;
using APBA_PortManagementAPI.Domain.ShippingAgent.Mappers;
using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Infrastructure;
using EnvironmentName = Microsoft.AspNetCore.Hosting.EnvironmentName;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.Services
{
    public class ShippingAgentOrgService
    {
        private readonly APBA_PortManagementDbContext _dbContext;

        private readonly IShippingAgentOrgRepository _shippingAgentOrgRepository;
        private readonly IShippingAgentRepService _shippingAgentRepService;
        private readonly IUnitOfWork _unitOfWork;

        public ShippingAgentOrgService(IUnitOfWork unitOfWork, IShippingAgentOrgRepository shippingAgentOrgRepository, IShippingAgentRepService shippingAgentRepService, APBA_PortManagementDbContext dbContext)
        {
            _dbContext = dbContext;
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _shippingAgentOrgRepository = shippingAgentOrgRepository ??
                                          throw new ArgumentNullException(nameof(shippingAgentOrgRepository));
            _shippingAgentRepService = shippingAgentRepService ??  throw new ArgumentNullException(nameof(shippingAgentRepService));
        }

        public async Task<List<ShippingAgentOrgDto>> GetAllAsync() =>
            (await _shippingAgentOrgRepository.GetAllAsync()).ToDtoList();

        public async Task<ShippingAgentOrgDto?> GetByIdAsync(TaxNumber id)
            => (await _shippingAgentOrgRepository.GetByIdAsync(id))?.ToDto();


        public async Task<ShippingAgentOrgDto> AddAsync(CreateShippingAgentOrgDto dto, CreateShippingAgentRepDto repDto)
        {
            ArgumentNullException.ThrowIfNull(dto);
            ArgumentNullException.ThrowIfNull(repDto);

            var id = new TaxNumber(dto.TaxNumber);
            var existing = await _shippingAgentOrgRepository.GetByIdAsync(id);
            if (existing != null)
                throw new InvalidOperationException($"Organization '{dto.TaxNumber}' already exists.");

            var org = dto.FromCreatingDto();

            // Use EF Core transaction
            await using var transaction = await _dbContext.Database.BeginTransactionAsync();
            try
            {
                // Add the organization
                await _shippingAgentOrgRepository.AddAsync(org);

                // Add the representative
                var nrep = await _shippingAgentRepService.AddAsyncWOrg(repDto);
                if (nrep == null)
                {
                    throw new InvalidOperationException("Failed to create representative. Organization was not created.");
                }

                // Commit changes to DB
                await _unitOfWork.CommitAsync();
                await transaction.CommitAsync();

                return org.ToDto();
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }



        public async Task<ShippingAgentOrgDto?> UpdateAsync(ShippingAgentOrgDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);
            var org = await dto.ToDomainAsync(
                _shippingAgentOrgRepository,
                updateFields: true);
            if (org == null) return null;

            await _unitOfWork.CommitAsync();
            return org.ToDto();

        }
        public async Task<ShippingAgentOrgDto?> DeleteAsync(TaxNumber id)
        {
            var org = await _shippingAgentOrgRepository.GetByIdAsync(id);
            if (org is null) return null;

            _shippingAgentOrgRepository.Remove(org);
            await _unitOfWork.CommitAsync();

            return org.ToDto();
        }

    }
}

