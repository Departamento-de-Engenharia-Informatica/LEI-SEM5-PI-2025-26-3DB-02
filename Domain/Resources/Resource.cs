using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects; // Name
using APBA_PortManagementAPI.Domain.Enums;        // ResourceType, AvailabilityType

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Physical resource used in port operations (Aggregate Root).
    /// - Identity: StringId&lt;Resource&gt;
    /// - System lifecycle: <see cref="Active"/> (soft on/off in the app)
    /// - Operational lifecycle: <see cref="AvailabilityType"/> (Active / Unavailable / OutOfService)
    /// - Classification: <see cref="ResourceType"/> (STS_CRANE, YARD_CRANE, TRUCK, ...)
    /// - Optional attributes: <see cref="Setup"/>, <see cref="Capacity"/>, <see cref="Unavailability"/>
    /// </summary>
    public sealed class Resource : IAggregateRoot<StringId<Resource>>
    {
        /// <summary>Aggregate identifier (strongly-typed string).</summary>
        public StringId<Resource> Id { get; private set; }

        /// <summary>Human-readable name (e.g., "STS Crane #1").</summary>
        public Name Name { get; private set; }

        /// <summary>
        /// System-level flag (archive/visibility). Not the operational status.
        /// True = visível/ativo no sistema; False = arquivado/oculto.
        /// </summary>
        public bool Active { get; private set; } = true;

        /// <summary>Operational status in the port (Active / Unavailable / OutOfService).</summary>
        public AvailabilityType AvailabilityType { get; private set; }

        /// <summary>Kind of resource (STS_CRANE, YARD_CRANE, TRUCK, ...).</summary>
        public ResourceType ResourceType { get; private set; }

        /// <summary>Optional prep time before starting operations.</summary>
        public SetupTime? Setup { get; private set; }

        /// <summary>Optional capacity metrics (nullable by kind).</summary>
        public OperationalCapacity? Capacity { get; private set; }

        /// <summary>
        /// Optional planned downtime window; só permitido quando <see cref="AvailabilityType"/> ≠ <see cref="Domain.Enums.AvailabilityType.Active"/>.
        /// </summary>
        public UnavailabilityWindow? Unavailability { get; private set; }


        /// <summary>
        /// Main constructor used by application layer when registering a resource.
        /// Defaults: Active = true; AvailabilityType = Active.
        /// </summary>
        public Resource(
            string id,
            Name name,
            ResourceType resourceType,
            SetupTime? setup = null,
            OperationalCapacity? capacity = null,
            AvailabilityType availabilityType = AvailabilityType.Active,
            bool active = true)
        {
            if (string.IsNullOrWhiteSpace(id))
                throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));

            Id = new StringId<Resource>(id);
            ResourceType = resourceType;
            Setup = setup;
            Capacity = capacity;

            Active = active;
            AvailabilityType = availabilityType;

            // Enforce invariants on creation
            EnsureUnavailabilityConsistency();
        }

        /// <summary>EF Core parameterless constructor.</summary>
        private Resource() { }


        /// <summary>Marks the record active in the system (visible/usable).</summary>
        public void Activate() => Active = true;

        /// <summary>Marks the record inactive in the system (archived/hidden).</summary>
        public void Deactivate() => Active = false;
        

        /// <summary>Updates the human-readable name.</summary>
        public void UpdateName(Name newName)
        {
            Name = newName ?? throw new ArgumentNullException(nameof(newName));
        }

        /// <summary>Changes the resource type (classification).</summary>
        public void ChangeType(ResourceType newType) => ResourceType = newType;

        /// <summary>
        /// Changes the operational availability.
        /// Se definido para <see cref="Domain.Enums.AvailabilityType.Active"/>, limpa a janela de indisponibilidade.
        /// </summary>
        public void SetAvailability(AvailabilityType newStatus)
        {
            AvailabilityType = newStatus;

            // Se ficou Active, remove qualquer indisponibilidade planeada
            if (AvailabilityType == AvailabilityType.Active)
                Unavailability = null;

            EnsureUnavailabilityConsistency();
        }

        /// <summary>Sets or clears the setup time (minutes + optional description).</summary>
        public void PutSetup(SetupTime? setup) => Setup = setup;

        /// <summary>Replaces the capacity metrics (any of them may be null).</summary>
        public void PutCapacity(OperationalCapacity? capacity) => Capacity = capacity;

        /// <summary>
        /// Registers/clears a planned unavailability window.
        /// Permitido apenas se <see cref="AvailabilityType"/> for <see cref="Domain.Enums.AvailabilityType.Unavailable"/> ou <see cref="Domain.Enums.AvailabilityType.OutOfService"/>.
        /// </summary>
        public void PutUnavailability(UnavailabilityWindow? window)
        {
            Unavailability = window;
            EnsureUnavailabilityConsistency();
        }

        /// <summary>
        /// Invariant: não pode existir <see cref="Unavailability"/> quando <see cref="AvailabilityType"/> é <see cref="Domain.Enums.AvailabilityType.Active"/>.
        /// </summary>
        private void EnsureUnavailabilityConsistency()
        {
            if (AvailabilityType == AvailabilityType.Active && Unavailability is not null)
                throw new InvalidOperationException(
                    "Cannot define an UnavailabilityWindow while AvailabilityType is Active.");
        }

        public override string ToString()
            => $"{Id.AsString()} | {Name} | {ResourceType} [{AvailabilityType}] Active={Active}";
    }
    

    /// <summary>Value Object: preparation time before operations (minutes + optional description).</summary>
    public sealed class SetupTime
    {
        public int Minutes { get; }
        public string? Description { get; }

        public SetupTime(int minutes, string? description = null)
        {
            if (minutes < 0) throw new ArgumentException("Setup time cannot be negative.", nameof(minutes));
            Minutes = minutes;
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
        }
    }

    /// <summary>
    /// Value Object: capacity metrics.
    /// Todas as propriedades são opcionais; usa as relevantes para o tipo de recurso.
    /// </summary>
    public sealed class OperationalCapacity
    {
        public float? ContainersPerHour { get; }
        public float? ContainersPerTrip { get; }
        public float? AvgSpeedKmPerHour { get; }

        public OperationalCapacity(float? containersPerHour, float? containersPerTrip, float? avgSpeedKmPerHour)
        {
            if (containersPerHour is < 0) throw new ArgumentException("Containers/hour cannot be negative.", nameof(containersPerHour));
            if (containersPerTrip  is < 0) throw new ArgumentException("Containers/trip cannot be negative.", nameof(containersPerTrip));
            if (avgSpeedKmPerHour  is < 0) throw new ArgumentException("Average speed cannot be negative.", nameof(avgSpeedKmPerHour));

            ContainersPerHour = containersPerHour;
            ContainersPerTrip = containersPerTrip;
            AvgSpeedKmPerHour = avgSpeedKmPerHour;
        }
    }
    
}
