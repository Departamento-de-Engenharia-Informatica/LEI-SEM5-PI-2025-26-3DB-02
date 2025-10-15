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

        // ---------------- Resources (updated to support many-to-many entity relation) ----------------

        /// <summary>
        /// Backing field for resources available at this dock (e.g., cranes, trucks).
        /// This is a field so EF Core can map it as a field-backed navigation in many-to-many.
        /// </summary>
        public readonly List<Resource> _resources = new();

        /// <summary>
        /// Read-only view of resources associated to this dock.
        /// </summary>
        public IReadOnlyCollection<Resource> Resources => _resources.AsReadOnly();

        // ---------------- Allowed Vessel Types (left unchanged as requested) ----------------

        /// <summary>Vessel types that are allowed to dock here.</summary>
        public List<VesselType> AllowedVesselTypes = new();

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
        public Dock() { } // For ORM

        /// <summary>
        /// Creates a new dock with explicit availability.
        /// </summary>
        public Dock(
            StringId<Dock> id,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location,
            AvailabilityType availability)
            : this(id, name, lengthM, depthM, maxDraftM, location)
        {
            SetAvailability(availability);
        }

        // ----------------- Mutations -----------------

        /// <summary>Updates the dock name.</summary>
        public void UpdateName(Name newName)
        {
            Name = newName ?? throw new ArgumentNullException(nameof(newName));
        }

        /// <summary>Updates dimensions and constraints in meters.</summary>
        public void UpdateDimensions(float lengthM, float depthM, float maxDraftM)
            => SetDimensions(lengthM, depthM, maxDraftM);

        /// <summary>Updates the location.</summary>
        public void UpdateLocation(Location newLocation)
        {
            Location = newLocation ?? throw new ArgumentNullException(nameof(newLocation));
        }

        /// <summary>
        /// Sets the current availability state of the dock.
        /// If set to Active, any existing unavailability window is cleared.
        /// </summary>
        public void SetAvailability(AvailabilityType availability)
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

        // ----------------- Vessel type management (unchanged) -----------------

        public void AddAllowedVesselType(VesselType type)
        {
            ArgumentNullException.ThrowIfNull(type);
            if (AllowedVesselTypes.Any(t => t.Id.Equals(type.Id))) return;
            AllowedVesselTypes.Add(type);
        }

        public void RemoveAllowedVesselType(VesselType type)
        {
            if (type is null) return;
            AllowedVesselTypes.RemoveAll(t => t.Id.Equals(type.Id));
        }

        public void ReplaceAllowedVesselTypes(List<VesselType> types)
        {
            ArgumentNullException.ThrowIfNull(types);

            if (types.Any(t => t is null))
                throw new ArgumentException("Allowed vessel type list cannot contain nulls.", nameof(types));

            AllowedVesselTypes.Clear();
            AllowedVesselTypes.AddRange(types.DistinctBy(t => t.Id));
        }

        public bool CanAccommodate(VesselType type)
        {
            ArgumentNullException.ThrowIfNull(type);
            return AllowedVesselTypes.Any(t => t.Id == type.Id);
        }

        // ----------------- Resource management (updated) -----------------

        /// <summary>
        /// Replaces the entire resource list with existing Resource entities (no duplicates by Id).
        /// </summary>
        public void ReplaceResources(List<Resource> resources)
        {
            ArgumentNullException.ThrowIfNull(resources);

            if (resources.Any(r => r is null))
                throw new ArgumentException("Resources cannot contain nulls.", nameof(resources));

            if (resources.GroupBy(r => r.Id).Any(g => g.Count() > 1))
                throw new ArgumentException("Duplicate resource IDs are not allowed.", nameof(resources));

            _resources.Clear();
            _resources.AddRange(resources.DistinctBy(r => r.Id));
        }

        /// <summary>
        /// Adds an existing Resource if it is not already associated.
        /// </summary>
        public void AddResource(Resource resource)
        {
            ArgumentNullException.ThrowIfNull(resource);
            if (_resources.Any(r => r.Id.Equals(resource.Id))) return;
            _resources.Add(resource);
        }

        /// <summary>
        /// Removes resources by type (no-op if not found).
        /// </summary>
        public void RemoveResource(string type)
        {
            if (string.IsNullOrWhiteSpace(type)) return;
            _resources.RemoveAll(r => r.Type == type);
        }

        // ----------------- Internals -----------------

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

        public override string ToString()
            => $"{Id.AsString()} - {Name} [{Availability}] | {LengthM}m x {DepthM}m depth, max draft {MaxDraftM}m @ {Location} " +
               $"{(UnavailabilityWindow != null ? $"| Unavailable: {UnavailabilityWindow}" : "")}";
    }
}
