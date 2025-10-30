using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.OperationalStaffs
{
    /// <summary>
    /// Data Transfer Object (DTO) representing an operational staff member.
    /// </summary>
    /// <remarks>
    /// This DTO is used to transfer staff data between application layers or APIs.
    /// It includes personal information, contact, availability, active status, 
    /// assigned qualifications, shifts, and unavailability windows.
    /// </remarks>
    public class OperationalStaffDto
    {
        /// <summary>
        /// Unique mecanographic number of the staff member
        /// </summary>
        public MecanographicNumber Id { get; set; }
        
        /// <summary>
        /// First name of the staff member.
        /// </summary>
        public string FirstName { get; set; }

        /// <summary>
        /// Last name of the staff member.
        /// </summary>
        public string LastName { get; set; }

        /// <summary>
        /// Email address of the staff member.
        /// </summary>
        public string Email { get; set; }

        /// <summary>
        /// Phone number of the staff member.
        /// </summary>
        public string PhoneNumber { get; set; }

        /// <summary>
        /// Indicates whether the staff member is active.
        /// </summary>
        public bool Active { get; set; }

        /// <summary>
        /// Current availability type (Active, Unavailable, OutOfService).
        /// </summary>
        public AvailabilityType Availability { get; set; }

        /// <summary>
        /// List of qualifications assigned to the staff member.
        /// </summary>
        public List<QualificationDto> Qualifications { get; set; } = new();

        /// <summary>
        /// List of shifts assigned to the staff member.
        /// </summary>
        public List<Shift> Shifts { get; set; } = new();

        /// <summary>
        /// List of unavailability windows for the staff member.
        /// </summary>
        public List<UnavailabilityWindow> UnavailabilityWindows { get; set; } = new();

        public OperationalStaffDto() { }
        
        /// <summary>
        /// Constructs a new DTO from primitives and optional collections.
        /// </summary>
        /// <param name="id"></param>
        /// <param name="name"></param>
        /// <param name="email"></param>
        /// <param name="phone"></param>
        /// <param name="active"></param>
        /// <param name="availability"></param>
        /// <param name="qualifications"></param>
        /// <param name="shifts"></param>
        /// <param name="unavailabilityWindows"></param>
        public OperationalStaffDto(MecanographicNumber id, Name name, Email email, PhoneNumber phone, bool active,
            AvailabilityType availability, List<Qualification>? qualifications,
            List<Shift>? shifts, List<UnavailabilityWindow>? unavailabilityWindows)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            FirstName = name.FirstName;
            LastName = name.LastName;
            Email = email.Address;
            PhoneNumber = phone.Number;
            Active = active;
            Availability = availability;
            
            if (qualifications != null)
                Qualifications = qualifications.Select(q => new QualificationDto(q.Id.EntityID, q.Description)).ToList();
            if (shifts != null)
                Shifts = shifts.ToList();
            if (unavailabilityWindows != null)
                UnavailabilityWindows = unavailabilityWindows.ToList();
            
        }
    }
}