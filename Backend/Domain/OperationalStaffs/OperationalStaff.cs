using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.OperationalStaffs
{
    /// <summary>
    /// Represents an operational staff member within the port management system.
    /// - Aggregate Root identified by a strongly-typed mecanographic number.
    /// - Contains personal information, availability, active status, unavailability windows, shifts, and qualifications.
    /// - Supports updating availability with enforced business rules:
    ///   * OutOfService requires an unavailability window
    ///   * Unavailable may optionally have an unavailability window
    /// </summary>
    public sealed class OperationalStaff : IAggregateRoot<MecanographicNumber>
    {
        /// <summary>Aggregate identifier (mecanographic number).</summary>
        public MecanographicNumber Id { get; private set; }

        /// <summary>Full name of the operational staff member.</summary>
        public Name Name { get; private set; }

        /// <summary>Staff member's phone number.</summary>
        public PhoneNumber PhoneNumber { get; private set; }

        /// <summary>Staff member's email address.</summary>
        public Email Email { get; private set; }

        /// <summary>Active status (true = active, false = inactive).</summary>
        public bool Active { get; private set; }

        /// <summary>Current availability type (Active, Unavailable, OutOfService).</summary>
        public AvailabilityType Availability { get; private set; }

        /// <summary>
        /// Collection of unavailability windows.
        /// - Mandatory if Availability is OutOfService.
        /// - Optional if Availability is Unavailable.
        /// </summary>
        public List<UnavailabilityWindow> UnavailabilityWindows = new();

        /// <summary>Collection of shifts assigned to the staff member.</summary>
        public List<Shift> Shifts = new();
        
        /// <summary>Collection of qualifications assigned to the staff member.</summary>
        public List<Qualification> Qualifications = new();
        

        /// <summary>
        /// Creates a new operational staff member.
        /// </summary>
        public OperationalStaff(
            MecanographicNumber id,
            Name name,
            PhoneNumber phone,
            Email email,
            bool active,
            AvailabilityType availability)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            PhoneNumber = phone ?? throw new ArgumentNullException(nameof(phone));
            Email = email ?? throw new ArgumentNullException(nameof(email));
            Active = active;
            Availability = availability;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="OperationalStaff"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private OperationalStaff() { } // For ORM
        
        // ---------------- Availability ----------------

        /// <summary>
        /// Updates the availability type and handles unavailability windows.
        /// </summary>
        public void UpdateAvailability(AvailabilityType newAvailability, UnavailabilityWindow? window = null)
        {
            switch (newAvailability)
            {
                case AvailabilityType.Active:
                    UnavailabilityWindows.Clear();
                    break;

                case AvailabilityType.Unavailable:
                    if (window != null)
                        UnavailabilityWindows.Add(window);
                    break;

                case AvailabilityType.OutOfService:
                    if (window == null)
                        throw new InvalidOperationException("OutOfService staff must have an unavailability window.");
                    UnavailabilityWindows.Clear();
                    UnavailabilityWindows.Add(window);
                    break;

                default:
                    throw new ArgumentOutOfRangeException(nameof(newAvailability), "Invalid availability type.");
            }

            Availability = newAvailability;
        }

        // ---------------- Activation / Contact ----------------

        /// <summary>Marks the staff member as inactive (not deleted, just unavailable for scheduling).</summary>
        public void Deactivate() => Active = false;

        /// <summary>Reactivates the staff member.</summary>
        public void Activate() => Active = true;

        /// <summary>Updates contact information.(name + contact)</summary>
        public void UpdateContactInfo(Name name, PhoneNumber phone, Email email)
        {
            Name = name ?? throw new ArgumentNullException(nameof(name));
            PhoneNumber = phone ?? throw new ArgumentNullException(nameof(phone));
            Email = email ?? throw new ArgumentNullException(nameof(email));
        }
        
        /// <summary>Updates contact information.(Only email and/or phoneNumber)</summary>
        public void UpdateContactChannels(Email? email = null, PhoneNumber? phone = null)
        {
            if (email is null && phone is null)
                throw new ArgumentException("Deve fornecer pelo menos um dos campos: email ou phone.");

            if (email is not null) Email = email;
            if (phone is not null) PhoneNumber = phone;
        }

        // ---------------- Shifts & Qualifications ----------------

        /// <summary>Adds a shift to the staff member.</summary>
        public void AddShift(Shift shift)
        {
            // 1) No Duplicates
            if (Shifts.Any(s => s.Equals(shift)))
                throw new InvalidOperationException("This shift is already assigned to the staff member.");

            // 2) No overlaps with another existent shift
            if (Shifts.Any(s => s.Overlaps(shift)))
                throw new InvalidOperationException("This shift overlaps an existing shift for the staff member.");

            Shifts.Add(shift);
        }

        /// <summary>
        /// Removes a shift from the staff member using value-based equality.
        /// </summary>
        /// <param name="shift">The shift to remove (value object).</param>
        /// <exception cref="ArgumentNullException">If shift is null.</exception>
        public void RemoveShift(Shift shift)
        {
            ArgumentNullException.ThrowIfNull(shift);

            // As Shift é VO, a igualdade é por componentes (Start/End/Until/Recurrence, etc.)
            Shifts.RemoveAll(s => s.Equals(shift));
        }



        /// <summary>Adds a qualification to the staff member.</summary>
        public void AddQualification(Qualification qualification)
        {
            ArgumentNullException.ThrowIfNull(qualification);
            if (Qualifications.Any(q => q.Id.Equals(qualification.Id)))
                throw new InvalidOperationException("Qualification already assigned to this staff member.");
            Qualifications.Add(qualification);
        }

        /// <summary>Removes a qualification from the staff member.</summary>
        public void RemoveQualification(Qualification qualification)
        {
            ArgumentNullException.ThrowIfNull(qualification);
            Qualifications.RemoveAll(q => q.Id.Equals(qualification.Id));
        }

        /// <summary>Returns a string representation of the staff member.</summary>
        public override string ToString()
            => $"{Id.AsString()} - {Name} ({Availability}) | Active={Active}";
    }
}