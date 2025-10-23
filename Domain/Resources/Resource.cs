using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Aggregate root representing a physical resource (STS crane, RTG, tractor, …).
    /// - 1:N Dock (optional)
    /// - M:N Qualification (navigation below; join is configured in EF)
    /// </summary>
    public sealed class Resource : IAggregateRoot<StringId<Resource>>
    {
        // ------------ Identity & basics ------------
        public StringId<Resource> Id { get; private set; }
        public Name Name { get; private set; }
        public bool Active { get; private set; } = true;

        public AvailabilityType AvailabilityType { get; private set; }
        public ResourceType ResourceType { get; private set; }

        // ------------ Value objects ------------
        public SetupTime?            Setup { get; private set; }
        public OperationalCapacity?  Capacity { get; private set; }
        public UnavailabilityWindow? Unavailability { get; private set; }

        // ------------ Relationships ------------
        // Optional FK to Dock
        public StringId<Dock>? DockId { get; private set; }
        public Dock? Dock { get; private set; }

        /// <summary>
        /// M:N navigation to Qualifications (the join is mapped in EF).
        /// THIS is the property your mapper and repository Include(...) use.
        /// </summary>
        public List<Qualification> Qualifications { get; private set; } = new();

        // ------------ Ctors ------------
        public Resource(
            string id,
            Name name,
            ResourceType resourceType,
            SetupTime? setup = null,
            OperationalCapacity? capacity = null,
            AvailabilityType availabilityType = AvailabilityType.Active,
            bool active = true)
        {
            if (string.IsNullOrWhiteSpace(id)) throw new ArgumentNullException(nameof(id));
            Id = new StringId<Resource>(id);
            Name = name ?? throw new ArgumentNullException(nameof(name));
            ResourceType = resourceType;
            Setup = setup;
            Capacity = capacity;
            AvailabilityType = availabilityType;
            Active = active;

            EnsureUnavailabilityConsistency();
        }

        // EF only
        private Resource() { }

        // ------------ Behavior ------------
        public void Activate()  => Active = true;
        public void Deactivate() => Active = false;

        public void UpdateName(Name newName) => Name = newName ?? throw new ArgumentNullException(nameof(newName));
        public void ChangeType(ResourceType newType) => ResourceType = newType;

        public void SetAvailability(AvailabilityType newStatus)
        {
            AvailabilityType = newStatus;
            if (AvailabilityType == AvailabilityType.Active)
                Unavailability = null; // Active implies no explicit unavailability
            EnsureUnavailabilityConsistency();
        }

        public void PutSetup(SetupTime? setup) => Setup = setup;
        public void PutCapacity(OperationalCapacity? capacity) => Capacity = capacity;

        public void PutUnavailability(UnavailabilityWindow? window)
        {
            Unavailability = window;
            EnsureUnavailabilityConsistency();
        }

        public void AssignToDock(Dock? dock)
        {
            Dock = dock;
            DockId = dock?.Id;
        }

        // ------------ Qualifications API ------------
        public void AddQualification(Qualification qualification)
        {
            ArgumentNullException.ThrowIfNull(qualification);
            if (Qualifications.Any(q => q.Id.Equals(qualification.Id)))
                throw new InvalidOperationException("Qualification already assigned to this resource.");
            Qualifications.Add(qualification);
        }

        public void RemoveQualification(Qualification qualification)
        {
            ArgumentNullException.ThrowIfNull(qualification);
            Qualifications.RemoveAll(q => q.Id.Equals(qualification.Id));
        }

        // ------------ Invariants ------------
        private void EnsureUnavailabilityConsistency()
        {
            if (AvailabilityType == AvailabilityType.Active && Unavailability is not null)
                throw new InvalidOperationException(
                    "Cannot define an UnavailabilityWindow while AvailabilityType is Active.");
        }

        public override string ToString()
            => $"{Id.AsString()} | {Name} | {ResourceType} [{AvailabilityType}] Active={Active} DockId={DockId?.AsString()}";
    }

    // --------- Value Objects used by Resource ---------

    public sealed class SetupTime
    {
        public int     Minutes     { get; }
        public string? Description { get; }

        public SetupTime(int minutes, string? description = null)
        {
            if (minutes < 0) throw new ArgumentException("Setup time cannot be negative.", nameof(minutes));
            Minutes = minutes;
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        }

        private SetupTime() { } // EF
    }

    public sealed class OperationalCapacity
    {
        public float? ContainersPerHour { get; }
        public float? ContainersPerTrip { get; }
        public float? AvgSpeedKmPerHour { get; }

        public OperationalCapacity(float? cph, float? cpt, float? speed)
        {
            if (cph   is < 0) throw new ArgumentException("Containers/hour cannot be negative.", nameof(cph));
            if (cpt   is < 0) throw new ArgumentException("Containers/trip cannot be negative.",  nameof(cpt));
            if (speed is < 0) throw new ArgumentException("Average speed cannot be negative.",   nameof(speed));
            ContainersPerHour = cph;
            ContainersPerTrip = cpt;
            AvgSpeedKmPerHour = speed;
        }

        private OperationalCapacity() { } // EF
    }
}
