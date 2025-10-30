using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.OperationalStaffs
{
    /// <summary>
    /// Data Transfer Object for creating a new OperationalStaff member.
    /// Carries necessary information to create a staff member in the system.
    /// </summary>
    public class CreatingOperationalStaffDto
    {
        public MecanographicNumber Id { get; set; }
        public Name Name { get; set; }
        public Email Email { get; set; }
        public PhoneNumber PhoneNumber { get; set; }
        public AvailabilityType Availability { get; set; }
        public List<string>? QualificationIds { get; set; }
        
        public CreatingOperationalStaffDto(
            MecanographicNumber id,
            Name name,
            Email email,
            PhoneNumber phoneNumber,
            AvailabilityType availability,
            IEnumerable<string>? qualificationIds = null)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Email = email ?? throw new ArgumentNullException(nameof(email));
            PhoneNumber = phoneNumber ?? throw new ArgumentNullException(nameof(phoneNumber));
            Availability = availability;
            QualificationIds = qualificationIds?.ToList() ?? new List<string>();
        }
    }
}