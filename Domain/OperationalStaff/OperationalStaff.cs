using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.OperationalStaff
{
    
    /// <summary>
    /// Represents an operational staff member within the port management system.
    /// - Aggregate Root identified by a strongly-typed mecanographic number.
    /// - Contains personal information, availability, active status, unavailability windows, shifts, and qualifications.
    /// - Supports updating availability with enforced business rules:
    ///   * OutOfService requires an unavailability window
    ///   * Unavailable may optionally have an unavailability window
    /// </summary>
    public sealed class OperationalStaff : AggregateRoot<MecanographicNumber>
    {
        /// <summary>
        /// Full name of the operational staff member.
        /// </summary>
        public Name Name { get; private set; }
        
        /// <summary>
        /// Staff member's phone number.
        /// </summary>
        public PhoneNumber PhoneNumber { get; private set; }
        
        /// <summary>
        /// Staff member's email.
        /// </summary>
        public Email Email { get; private set; }
        
        /// <summary>
        /// Active status (true = active, false = inactive).
        /// </summary>
        public bool Active { get; private set; }
        
        /// <summary>
        /// Current availability type (Active, Unavailable, OutOfService).
        /// </summary>
        public AvailabilityType Availability { get; private set; }
        
        /// <summary>
        /// Collection of unavailability windows.
        /// - Mandatory if Availability is OutOfService.
        /// - Optional if Availability is Unavailable.
        /// </summary>
        private readonly List<UnavailabilityWindow> _unavailabilityWindows = new(); 
        public IReadOnlyCollection<UnavailabilityWindow> UnavailabilityWindows => _unavailabilityWindows.AsReadOnly();
    
        /// <summary>
        /// Collection of shifts assigned to the staff member.
        /// </summary>
        private readonly List<Shift> _shifts = new();
        public IReadOnlyCollection<Shift> Shifts => _shifts.AsReadOnly();

        /// <summary>
        /// Collection of qualifications assigned to the staff member.
        /// </summary>
        private readonly List<Qualification> _qualifications = new();
        public IReadOnlyCollection<Qualification> Qualifications => _qualifications.AsReadOnly();
    
        /// <summary>
        /// Protected constructor for ORM / EF Core.
        /// </summary>
        protected OperationalStaff() {}
        
        /// <summary>
        /// Constructor to create a new operational staff member.
        /// </summary>
        public OperationalStaff(MecanographicNumber id, Name name, PhoneNumber phone, Email email, bool active, AvailabilityType availability)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            PhoneNumber = phone ?? throw new ArgumentNullException(nameof(phone));
            Email = email ?? throw new ArgumentNullException(nameof(email));
            Active = active;
            Availability = availability;
        }
        
        
        
        
        /// <summary>
        /// Update the availability type and handle unavailability windows.
        /// </summary>
        public void UpdateAvailability(AvailabilityType newAvailability, UnavailabilityWindow? window = null)
        {
            switch (newAvailability)
            {
                case AvailabilityType.Active:
                    _unavailabilityWindows.Clear();
                    break;

                case AvailabilityType.Unavailable:
                    if (window != null)
                        _unavailabilityWindows.Add(window);
                    break;

                case AvailabilityType.OutOfService:
                    if (window == null)
                        throw new InvalidOperationException("OutOfService staff must have an unavailability window.");
                    _unavailabilityWindows.Clear();
                    _unavailabilityWindows.Add(window);
                    break;
            }

            Availability = newAvailability;
        }

        
        /// <summary>
        /// Marks the staff member as inactive (not deleted, just unavailable for scheduling).
        /// </summary>
        public void Deactivate()
        {
            Active = false;
        }
        
        /// <summary>
        /// Reactivates the staff member.
        /// </summary>
        public void Activate()
        {
            Active = true;
        }

        /// <summary>
        /// Update contact information.
        /// </summary>
        public void UpdateContactInfo(Name name, PhoneNumber phone, Email email)
        {
            Name = name ?? throw new ArgumentNullException(nameof(name));
            PhoneNumber = phone ?? throw new ArgumentNullException(nameof(phone));
            Email = email ?? throw new ArgumentNullException(nameof(email));
        }

        /// <summary>
        /// Add a shift to the staff member.
        /// </summary>
        public void AddShift(Shift shift)
        {
            if (shift == null) throw new ArgumentNullException(nameof(shift));
            _shifts.Add(shift);
        }

        /// <summary>
        /// Add a qualification to the staff member.
        /// </summary>
        public void AddQualification(Qualification qualification)
        {
            if (qualification == null) throw new ArgumentNullException(nameof(qualification));
            _qualifications.Add(qualification);
        }

        /// <summary>
        /// Remove a qualification from the staff member.
        /// </summary>
        public void RemoveQualification(Qualification qualification)
        {
            if (qualification == null) throw new ArgumentNullException(nameof(qualification));
            _qualifications.Remove(qualification);
        }
        
    }
}