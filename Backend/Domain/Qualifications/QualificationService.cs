using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.Qualifications
{

    /// <summary>
    /// Application service responsible for managing Qualification aggregates.
    /// Handles creation, update, retrieval, and ensures business rules are respected.
    /// </summary>
    public class QualificationService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IQualificationRepository _repo;
        private readonly IOperationalStaffRepository _staffRepo;

        /// <summary>
        /// Initializes a new instance of <see cref="QualificationService"/>.
        /// </summary>
        public QualificationService(IUnitOfWork unitOfWork, IQualificationRepository repo,  IOperationalStaffRepository staffRepo)
        {
            _repo = repo ?? throw new ArgumentNullException(nameof(repo));
            _staffRepo = staffRepo ?? throw new ArgumentNullException(nameof(staffRepo));
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
        }

        /// <summary>
        /// Retrieves all qualifications in the system.
        /// </summary>
        /// <returns>List of QualificationDto objects.</returns>
        public async Task<List<QualificationDto>> GetAllAsync()
        {
            var list = await _repo.GetAllAsync();

            return list.ToDtoList();
        }
        
        /// <summary>
        /// Retrieves a qualification by its ID.
        /// </summary>
        /// <param name="id">Qualification ID.</param>
        /// <returns>QualificationDto if found; otherwise null.</returns>
        public async Task<QualificationDto?> GetByIdAsync(StringId<Qualification> id)
        {
            var qualification = await _repo.GetByIdAsync(id);
            if (qualification == null) return null;

            return qualification?.ToDto();
        }
        
        /// <summary>
        /// Retrieves a qualification by its description.
        /// </summary>
        public async Task<QualificationDto?> GetByDescriptionAsync(string description)
        {
            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description cannot be null or empty.", nameof(description));

            var desc = description.Trim();
            var qualification = await _repo.GetByDescriptionAsync(desc);

            if (qualification == null)
                return null;


            return qualification?.ToDto();
        }

        /// <summary>
        /// Creates a new qualification.
        /// </summary>
        /// <param name="dto">DTO containing description and optional ID.</param>
        /// <returns>The created QualificationDto.</returns>
        public async Task<QualificationDto> AddAsync(CreatingQualificationDto dto)
        {
            if (dto == null) throw new ArgumentNullException(nameof(dto));

            if (await _repo.ExistsByDescriptionAsync(dto.Description))
                throw new InvalidOperationException($"A qualification with description '{dto.Description}' already exists.");
                
            var qualification = dto.FromCreatingDto(); // Guid.NewGuid().ToString() por defeito

            await _repo.AddAsync(qualification);
            await _unitOfWork.CommitAsync();

            return qualification.ToDto();
        }
        
        /// <summary>
        /// Updates the description of an existing qualification.
        /// </summary>
        /// <param name="dto">DTO with the ID and new description.</param>
        /// <returns>Updated QualificationDto or null if not found.</returns>
        public async Task<QualificationDto?> UpdateAsync(QualificationDto dto)
        {
            if (dto == null) throw new ArgumentNullException(nameof(dto));

            var qualification = await _repo.GetByIdAsync(new StringId<Qualification>(dto.Id));
            if (qualification == null) return null;

            if (!string.Equals(qualification.Description, dto.Description, StringComparison.OrdinalIgnoreCase))
            {
                if (await _repo.ExistsByDescriptionAsync(dto.Description))
                    throw new InvalidOperationException($"A qualification with description '{dto.Description}' already exists.");
            }
            
            qualification.UpdateDescription(dto.Description);
            await _unitOfWork.CommitAsync();

            return qualification.ToDto();
        }
        
        /// <summary>
        /// Deletes a qualification only if it is not referenced by any staff.
        /// Returns the deleted DTO or null if not found.
        /// Throws InvalidOperationException if it is still in use.
        /// </summary>
        public async Task<QualificationDto?> DeleteIfUnusedAsync(StringId<Qualification> id)
        {
            ArgumentNullException.ThrowIfNull(id);
            
            var qualification = await _repo.GetByIdAsync(id);
            if (qualification is null) return null;

            // Check references in OperationalStaff
            var inUseByStaff = await _staffRepo.HasAnyQualificationAsync(id.EntityID);
            if (inUseByStaff)
                throw new InvalidOperationException(
                    $"Cannot delete qualification '{id.EntityID}' because it is assigned to at least one staff member.");
            

            _repo.Remove(qualification);
            await _unitOfWork.CommitAsync();

            return qualification.ToDto();
        }
    }

}