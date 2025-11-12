using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.OperationalStaffs
{
    /// <summary>
    /// Application service responsible for managing OperationalStaff aggregates.
    /// Handles creation, retrieval, updates (contact info, availability, activation), 
    /// and assignment/removal of qualifications and shifts.
    /// </summary>
    public class OperationalStaffService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IOperationalStaffRepository _repo;
        private readonly IQualificationRepository _qualificationRepo;

        /// <summary>
        /// Initializes a new instance of <see cref="OperationalStaffService"/>.
        /// </summary>
        public OperationalStaffService(IUnitOfWork unitOfWork, IOperationalStaffRepository repo, IQualificationRepository qualificationRepo)
        {
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _repo = repo ?? throw new ArgumentNullException(nameof(repo));
            _qualificationRepo = qualificationRepo ?? throw new ArgumentNullException(nameof(qualificationRepo));
        }

        /// <summary>
        /// Retrieves all operational staff members.
        /// </summary>
        /// <returns>List of OperationalStaffDto objects.</returns>
        public async Task<List<OperationalStaffDto>> GetAllAsync()
        {
            var list = await _repo.GetAllAsync();
            return list.ToDtoList();
        }

        /// <summary>
        /// Retrieves a staff member by mecanographic number.
        /// </summary>
        public async Task<OperationalStaffDto?> GetByIdAsync(MecanographicNumber id)
        {
            var staff = await _repo.GetByIdAsync(id);
            if (staff == null) return null;
            
            return staff?.ToDto();
        }
        
        
        /// <summary>
        /// Searches staff by name, active status, or qualification ID.
        /// </summary>
        public async Task<List<OperationalStaffDto>> SearchAsync(string? name = null, bool? active = null, string? qualificationId = null)
        {
            var list = await _repo.SearchAsync(name, active, qualificationId);
            return list.ToDtoList();
        }
        
        /// <summary>
        /// Creates a new operational staff member.
        /// </summary>
        public async Task<OperationalStaffDto> AddAsync(CreatingOperationalStaffDto dto)
        { 
            ArgumentNullException.ThrowIfNull(dto);

            var staff = dto.ToDomain();
            
            // Assign qualifications if provided
            if (dto.QualificationIds is not null)
            {
                foreach (var qId in dto.QualificationIds.Where(id => !string.IsNullOrWhiteSpace(id)))
                {
                    var qualification = await _qualificationRepo.GetByIdAsync(new StringId<Qualification>(qId));
                    if (qualification != null)
                        staff.AddQualification(qualification);
                }
            }

            await _repo.AddAsync(staff);
            await _unitOfWork.CommitAsync();

            return staff.ToDto();
        }

        
        
        /// <summary>
        /// Updates contact information of a staff member. (name + contact)
        /// </summary>
        public async Task<OperationalStaffDto?> UpdateContactInfoAsync(MecanographicNumber id, Name name, PhoneNumber phone, Email email)
        {
            var staff = await _repo.GetByIdAsync(id);
            if (staff == null) return null;

            staff.UpdateContactInfo(name, phone, email);
            await _unitOfWork.CommitAsync();

            return staff.ToDto();
        }
        
        /// <summary>
        /// Updates partial contact (only email and/or phone)
        /// </summary>
        public async Task<OperationalStaffDto?> UpdateContactChannelsAsync(MecanographicNumber id, Email? email, PhoneNumber? phone)
        {
            var staff = await _repo.GetByIdAsync(id);
            if (staff == null) return null;

            staff.UpdateContactChannels(email, phone);
            await _unitOfWork.CommitAsync();

            return staff.ToDto();
        }
        
        /// <summary>
        /// Updates availability type of staff member.
        /// </summary>
        public async Task<OperationalStaffDto?> UpdateAvailabilityAsync(MecanographicNumber id, AvailabilityType availability, UnavailabilityWindow? window = null)
        {
            var staff = await _repo.GetByIdAsync(id);
            if (staff == null) return null;

            staff.UpdateAvailability(availability, window);
            await _unitOfWork.CommitAsync();

            return staff.ToDto();
        }

        /// <summary>
        /// Deactivates a staff member without deleting data.
        /// </summary>
        public async Task<OperationalStaffDto?> DeactivateAsync(MecanographicNumber id)
        {
            var staff = await _repo.GetByIdAsync(id);
            if (staff == null) return null;

            staff.Deactivate();
            await _unitOfWork.CommitAsync();
            
            return staff.ToDto();
        }

        /// <summary>
        /// Reactivates a staff member.
        /// </summary>
        public async Task<OperationalStaffDto?> ActivateAsync(MecanographicNumber id)
        {
            var staff = await _repo.GetByIdAsync(id);
            if (staff == null) return null;

            staff.Activate();
            await _unitOfWork.CommitAsync();
            
            return staff.ToDto();
        }

        /// <summary>
        /// Assigns a qualification to a staff member.
        /// </summary>
        public async Task<OperationalStaffDto?> AddQualificationAsync(MecanographicNumber staffId, string qualificationId)
        {
            var staff = await _repo.GetByIdAsync(staffId);
            if (staff == null) return null;

            var qualification = await _qualificationRepo.GetByIdAsync(new StringId<Qualification>(qualificationId));
            if (qualification != null)
            {
                staff.AddQualification(qualification);
                await _unitOfWork.CommitAsync();
            }

            return staff.ToDto();
        }
        
        /// <summary>
        /// Removes the assignment of a qualification to a staff member.
        /// </summary>
        public async Task<OperationalStaffDto?> RemoveQualificationAsync(MecanographicNumber staffId, string qualificationId)
        {
            var staff = await _repo.GetByIdAsync(staffId);
            if (staff == null) return null;

            var qualification = await _qualificationRepo.GetByIdAsync(new StringId<Qualification>(qualificationId));
            if (qualification != null)
            {
                staff.RemoveQualification(qualification);
                await _unitOfWork.CommitAsync();
            }

            return staff.ToDto();
        }
        
        /// <summary>
        /// Adds a new shift to a staff member.
        /// </summary>
        /// <param name="staffId">Staff member ID.</param>
        /// <param name="shift">Shift to add.</param>
        /// <returns>Updated <see cref="OperationalStaffDto"/> with the new shift.</returns>
        public async Task<OperationalStaffDto?> AddShiftAsync(MecanographicNumber staffId, Shift shift)
        {
            var staff = await _repo.GetByIdAsync(staffId);
            if (staff == null) return null;

            staff.AddShift(shift);
            await _unitOfWork.CommitAsync();

            return staff.ToDto();
        }

        /// <summary>
        /// Removes a shift from a staff member using value-based equality (Shift is a Value Object).
        /// </summary>
        /// <param name="staffId">Staff member ID.</param>
        /// <param name="start">Shift start date/time.</param>
        /// <param name="end">Shift end date/time.</param>
        /// <param name="until">Optional recurrence end date.</param>
        /// <param name="recurrence">Recurrence pattern of the shift.</param>
        /// <returns>Updated <see cref="OperationalStaffDto"/> after shift removal.</returns>
        public async Task<OperationalStaffDto?> RemoveShiftAsync(
            MecanographicNumber staffId,
            DateTime start,
            DateTime end,
            DateTime? until = null,
            Recurrence recurrence = Recurrence.None)
        {
            var staff = await _repo.GetByIdAsync(staffId);
            if (staff == null) return null;

            var shift = new Shift(start, end, recurrence, until);
            staff.RemoveShift(shift);
            await _unitOfWork.CommitAsync();
            
            return staff.ToDto();
        }
        
        
    }

}