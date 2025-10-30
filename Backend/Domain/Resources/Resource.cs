using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.Resources
{
    /// <summary>
    /// Aggregate root representing a physical resource (e.g., STS crane, RTG, terminal tractor).
    /// Relationships:
    /// - Dock (optional, 1:N from Dock to Resource)
    /// - Qualification (M:N; configured via an explicit join in EF)
    /// </summary>
    public sealed class Resource : IAggregateRoot<StringId<Resource>>
    {
        // ------------ Identity & basics ------------
        /// <summary>Aggregate identifier.</summary>
        public StringId<Resource> Id { get; private set; }

        /// <summary>Human-readable resource name.</summary>
        public Name Name { get; private set; }

        /// <summary>Whether the resource is active (enabled) in the system.</summary>
        public bool Active { get; private set; } = true;

        /// <summary>Operational availability state.</summary>
        public AvailabilityType AvailabilityType { get; private set; }

        /// <summary>Resource category/type (e.g., STS_Crane, Yard_Crane).</summary>
        public ResourceType ResourceType { get; private set; }

        // ------------ Value objects ------------
        /// <summary>Optional setup time (minutes + description).</summary>
        public SetupTime?            Setup { get; private set; }

        /// <summary>Optional capacity metrics.</summary>
        public OperationalCapacity?  Capacity { get; private set; }

        /// <summary>Optional unavailability window (only allowed when not <see cref="AvailabilityType.Active"/>).</summary>
        public UnavailabilityWindow? Unavailability { get; private set; }

        // ------------ Relationships ------------
        /// <summary>Optional foreign key to the parent dock.</summary>
        public StringId<Dock>? DockId { get; private set; }

        /// <summary>Optional navigation to the parent dock.</summary>
        public Dock? Dock { get; private set; }

        /// <summary>
        /// M:N navigation to <see cref="Qualification"/> (the join is mapped in EF).
        /// This is the collection used by mappers and repositories (Include/ThenInclude).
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

        /// <summary>Constructor for ORM use only.</summary>
        private Resource() { }

        // ------------ Behavior ------------
        /// <summary>Marks the resource as active.</summary>
        public void Activate()  => Active = true;

        /// <summary>Marks the resource as inactive.</summary>
        public void Deactivate() => Active = false;

        /// <summary>Updates the resource name.</summary>
        public void UpdateName(Name newName) => Name = newName ?? throw new ArgumentNullException(nameof(newName));

        /// <summary>Changes the resource type.</summary>
        public void ChangeType(ResourceType newType) => ResourceType = newType;

        /// <summary>
        /// Sets the availability. When set to <see cref="AvailabilityType.Active"/>,
        /// the unavailability window is cleared.
        /// </summary>
        public void SetAvailability(AvailabilityType newStatus)
        {
            AvailabilityType = newStatus;
            if (AvailabilityType == AvailabilityType.Active)
                Unavailability = null; // Active implies no explicit unavailability
            EnsureUnavailabilityConsistency();
        }

        /// <summary>Replaces the setup definition.</summary>
        public void PutSetup(SetupTime? setup) => Setup = setup;

        /// <summary>Replaces the capacity definition.</summary>
        public void PutCapacity(OperationalCapacity? capacity) => Capacity = capacity;

        /// <summary>Sets or clears the unavailability window (must not exist when Active).</summary>
        public void PutUnavailability(UnavailabilityWindow? window)
        {
            Unavailability = window;
            EnsureUnavailabilityConsistency();
        }

        /// <summary>Assigns the resource to a dock (or clears the assignment).</summary>
        public void AssignToDock(Dock? dock)
        {
            Dock = dock;
            DockId = dock?.Id;
        }

        // ------------ Qualifications API ------------
        /// <summary>Adds a qualification to this resource (no duplicates allowed).</summary>
        public void AddQualification(Qualification qualification)
        {
            ArgumentNullException.ThrowIfNull(qualification);
            if (Qualifications.Any(q => q.Id.Equals(qualification.Id)))
                throw new InvalidOperationException("Qualification already assigned to this resource.");
            Qualifications.Add(qualification);
        }

        /// <summary>Removes a qualification from this resource (no-op if not present).</summary>
        public void RemoveQualification(Qualification qualification)
        {
            ArgumentNullException.ThrowIfNull(qualification);
            Qualifications.RemoveAll(q => q.Id.Equals(qualification.Id));
        }

        // ------------ Invariants ------------
        /// <summary>
        /// Ensures that an unavailability window is not present when the resource is Active.
        /// </summary>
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

    /// <summary>Represents a setup duration and optional note for preparing a resource.</summary>
    public sealed class SetupTime
    {
        /// <summary>Total setup time in minutes (non-negative).</summary>
        public int     Minutes     { get; }

        /// <summary>Optional textual description of the setup.</summary>
        public string? Description { get; }

        public SetupTime(int minutes, string? description = null)
        {
            if (minutes < 0) throw new ArgumentException("Setup time cannot be negative.", nameof(minutes));
            Minutes = minutes;
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        }

        private SetupTime() { } // EF
    }

    /// <summary>Capacity metrics for a resource (all fields optional and non-negative).</summary>
    public sealed class OperationalCapacity
    {
        /// <summary>Throughput in containers per hour.</summary>
        public float? ContainersPerHour { get; }

        /// <summary>Containers moved per trip/operation.</summary>
        public float? ContainersPerTrip { get; }

        /// <summary>Average movement speed in km/h (when applicable).</summary>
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
