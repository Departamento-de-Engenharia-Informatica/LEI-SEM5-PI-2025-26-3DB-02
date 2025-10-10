using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Qualifications
{

    /// <summary>
    /// Application service responsible for managing Qualification aggregates.
    /// Handles creation, update, retrieval, and ensures business rules are respected.
    /// </summary>
    public class QualificationService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IQualificationRepository _repo;

        /// <summary>
        /// Initializes a new instance of <see cref="QualificationService"/>.
        /// </summary>
        /// <param name="repo">Repository for Qualification entities.</param>
        /// <param name="unitOfWork">Unit of Work for transactional commits.</param>
        public QualificationService(IUnitOfWork unitOfWork, IQualificationRepository repo)
        {
            _repo = repo ?? throw new ArgumentNullException(nameof(repo));
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
        }

        /// <summary>
        /// Retrieves all qualifications in the system.
        /// </summary>
        /// <returns>List of QualificationDto objects.</returns>
        public async Task<List<QualificationDto>> GetAllAsync()
        {
            var list = await _repo.GetAllAsync();

            return list.ConvertAll(q => new QualificationDto(
                Guid.Parse(q.Id.Value),
                q.Description
            ));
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

            return new QualificationDto(
                Guid.Parse(qualification.Id.Value),
                qualification.Description
            );
        }

        /// <summary>
        /// Creates a new qualification.
        /// </summary>
        /// <param name="dto">DTO containing description and optional ID.</param>
        /// <returns>The created QualificationDto.</returns>
        public async Task<QualificationDto> AddAsync(CreatingQualificationDto dto)
        {
            if (dto == null) throw new ArgumentNullException(nameof(dto));

            // Create a new qualification with a GUID string as ID
            var id = Guid.NewGuid().ToString();
            var qualification = Qualification.Create(id, dto.Description);

            await _repo.AddAsync(qualification);
            await _unitOfWork.CommitAsync();

            return new QualificationDto(Guid.Parse(id), qualification.Description);
        }
        
        /// <summary>
        /// Updates the description of an existing qualification.
        /// </summary>
        /// <param name="dto">DTO with the ID and new description.</param>
        /// <returns>Updated QualificationDto or null if not found.</returns>
        public async Task<QualificationDto?> UpdateAsync(QualificationDto dto)
        {
            if (dto == null) throw new ArgumentNullException(nameof(dto));

            var qualification = await _repo.GetByIdAsync(new StringId<Qualification>(dto.Id.ToString()));
            if (qualification == null) return null;

            qualification.UpdateDescription(dto.Description);
            await _unitOfWork.CommitAsync();

            return new QualificationDto(Guid.Parse(qualification.Id.Value), qualification.Description);
        }
    }

}