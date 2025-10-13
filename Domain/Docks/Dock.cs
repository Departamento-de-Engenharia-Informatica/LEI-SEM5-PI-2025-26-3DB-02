using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.Resources;
using System.Linq;

namespace APBA_PortManagementAPI.Domain.Docks
{
    /// <summary>
    /// Represents a physical dock inside the port.
    /// - Aggregate Root identified by a strongly-typed string ID.
    /// - Contains name, location, physical constraints, resources, and allowed vessel types.
    /// </summary>
    public sealed class Dock : IAggregateRoot<StringId<Dock>>
    {
        /// <summary>Aggregate identifier.</summary>
        public StringId<Dock> Id { get; private set; }

        /// <summary>Human-readable dock name (e.g., "Main Berth").</summary>
        public Name Name { get; private set; }

        /// <summary>Dock length in meters.</summary>
        public float LengthM { get; private set; }

        /// <summary>Water depth at the berth (meters).</summary>
        public float DepthM { get; private set; }

        /// <summary>Maximum allowed draft for vessels (meters).</summary>
        public float MaxDraftM { get; private set; }

        /// <summary>Physical location inside the port (e.g., terminal + berth).</summary>
        public Location Location { get; private set; }

        /// <summary>Current operational availability of the dock.</summary>
        public AvailabilityType Availability { get; private set; }

        /// <summary>A single period during which the dock is unavailable (e.g., maintenance, downtime).</summary>
        public UnavailabilityWindow? UnavailabilityWindow { get; private set; }

        /// <summary>Resources available at this dock (e.g., cranes, trucks).</summary>
        public List<Resource> _resources = new();

        /// <summary>Vessel types that are allowed to dock here.</summary>
        public List<VesselType> _allowedVesselTypes = new();

        /// <summary>
        /// Creates a new dock with validation (basic constructor).
        /// </summary>
        public Dock(
            StringId<Dock> id,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Location = location ?? throw new ArgumentNullException(nameof(location));

            SetDimensions(lengthM, depthM, maxDraftM);
            SetAvailability(AvailabilityType.Active);
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="Dock"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private Dock() { } // For ORM

        /// <summary>
        /// Creates a new dock with explicit availability and optional resources.
        /// </summary>
        public Dock(
            StringId<Dock> id,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location,
            AvailabilityType availability,
            List<Resource>? resources = null)
            : this(id, name, lengthM, depthM, maxDraftM, location)
        {
            SetAvailability(availability);

            if (resources is not null)
            {
                ReplaceResources(resources);
            }
        }

        // ----------------- Mutations -----------------

        /// <summary>
        /// Updates the dock name.
        /// </summary>
        public void UpdateName(Name newName)
        {
            Name = newName ?? throw new ArgumentNullException(nameof(newName));
        }

        /// <summary>
        /// Updates dimensions and constraints in meters.
        /// </summary>
        public void UpdateDimensions(float lengthM, float depthM, float maxDraftM)
            => SetDimensions(lengthM, depthM, maxDraftM);

        /// <summary>
        /// Updates the location.
        /// </summary>
        public void UpdateLocation(Location newLocation)
        {
            Location = newLocation ?? throw new ArgumentNullException(nameof(newLocation));
        }

        /// <summary>
        /// Sets the current availability state of the dock.
        /// If set to Active, any existing unavailability window is cleared.
        /// </summary>
        private void SetAvailability(AvailabilityType availability)
        {
            Availability = availability;

            if (availability == AvailabilityType.Active)
            {
                UnavailabilityWindow = null;
            }
        }

        /// <summary>
        /// Sets or updates the dock's unavailability window.
        /// Can only be set if the dock is Unavailable or OutOfService.
        /// </summary>
        public void SetUnavailabilityWindow(UnavailabilityWindow? window)
        {
            if (window != null)
            {
                if (Availability != AvailabilityType.Unavailable && Availability != AvailabilityType.OutOfService)
                {
                    throw new InvalidOperationException(
                        "Cannot set an unavailability window unless the dock availability is Unavailable or OutOfService.");
                }
            }

            UnavailabilityWindow = window;
        }

        // ----------------- Vessel type management -----------------

        /// <summary>
        /// Adds a vessel type that is allowed to dock here (ignores duplicates).
        /// </summary>
        public void AddAllowedVesselType(VesselType type)
        {
            ArgumentNullException.ThrowIfNull(type);
            if (_allowedVesselTypes.Any(t => t.Id.Equals(type.Id))) return;
            _allowedVesselTypes.Add(type);
        }

        /// <summary>
        /// Removes a vessel type from the allowed list.
        /// </summary>
        public void RemoveAllowedVesselType(VesselType type)
        {
            if (type is null) return;
            _allowedVesselTypes.RemoveAll(t => t.Id.Equals(type.Id));
        }

        /// <summary>
        /// Replaces the full list of allowed vessel types.
        /// </summary>
        public void SetAllowedVesselTypes(List<VesselType> types)
        {
            ArgumentNullException.ThrowIfNull(types);

            if (types.Any(t => t is null))
                throw new ArgumentException("Allowed vessel type list cannot contain nulls.", nameof(types));

            _allowedVesselTypes.Clear();
            _allowedVesselTypes.AddRange(types.DistinctBy(t => t.Id));
        }

        /// <summary>
        /// Checks if a given vessel type is allowed to dock here.
        /// </summary>
        public bool CanAccommodate(VesselType type)
        {
            ArgumentNullException.ThrowIfNull(type);
            return _allowedVesselTypes.Any(t => t.Id == type.Id);
        }

        // ----------------- Resource management -----------------

        /// <summary>
        /// Replaces the entire resource list (no duplicate types allowed).
        /// </summary>
        public void ReplaceResources(List<Resource> resources)
        {
            ArgumentNullException.ThrowIfNull(resources);

            if (resources.Any(r => r is null))
                throw new ArgumentException("Resources cannot contain nulls.", nameof(resources));

            if (resources.GroupBy(r => r.Type).Any(g => g.Count() > 1))
                throw new ArgumentException("Duplicate resource types are not allowed.", nameof(resources));

            _resources.Clear();
            _resources.AddRange(resources.Select(r => new Resource(r.Type, r.Quantity)));
        }
        
        /// <summary>
        /// Adds a new resource type if it doesn't already exist.
        /// </summary>
        public void AddResource(Resource resource)
        {
            ArgumentNullException.ThrowIfNull(resource);
            if (_resources.Any(t => t.Id.Equals(resource.Id))) return;
            _resources.Add(resource);
        }

        /// <summary>
        /// Removes a resource by type (no-op if not found).
        /// </summary>
        public void RemoveResource(string type)
        {
            if (string.IsNullOrWhiteSpace(type)) return;
            _resources.RemoveAll(r => r.Type == type);
        }

        // ----------------- Internals -----------------

        /// <summary>
        /// Validates and sets dimension values.
        /// </summary>
        private void SetDimensions(float lengthM, float depthM, float maxDraftM)
        {
            if (lengthM <= 0) throw new ArgumentException("Length must be positive.", nameof(lengthM));
            if (depthM <= 0) throw new ArgumentException("Depth must be positive.", nameof(depthM));
            if (maxDraftM <= 0) throw new ArgumentException("Max draft must be positive.", nameof(maxDraftM));
            if (maxDraftM > depthM)
                throw new ArgumentException("Max draft cannot exceed water depth.", nameof(maxDraftM));

            LengthM = lengthM;
            DepthM = depthM;
            MaxDraftM = maxDraftM;
        }

        /// <summary>
        /// String representation for a Dock.
        /// </summary>
        public override string ToString()
            =>
                $"{Id.AsString()} - {Name} [{Availability}] | {LengthM}m x {DepthM}m depth, max draft {MaxDraftM}m @ {Location} " +
                $"{(UnavailabilityWindow != null ? $"| Unavailable: {UnavailabilityWindow}" : "")}";
    }
}
