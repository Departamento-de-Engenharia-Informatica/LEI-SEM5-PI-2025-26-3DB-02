using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;

namespace APBA_PortManagementAPI.Backend.Domain.Docks
{
    /// <summary>
    /// Represents a physical dock inside the port.
    /// - Aggregate Root identified by a strongly-typed string ID.
    /// - Contains name, location, physical constraints, resources, and allowed vessel types.
    /// </summary>
    public sealed class Dock : IAggregateRoot<StringId<Dock>>
    {
        public StringId<Dock> Id { get; private set; }
        public Name Name { get; private set; }
        public float LengthM { get; private set; }
        public float DepthM { get; private set; }
        public float MaxDraftM { get; private set; }
        public Location Location { get; private set; }
        public AvailabilityType Availability { get; private set; }
        public UnavailabilityWindow? UnavailabilityWindow { get; private set; }

        /// <summary>
        /// Backing field for resources available at this dock (e.g., cranes, trucks).
        /// </summary>
        public readonly List<Resource> _resources = new();

        public IReadOnlyCollection<Resource> Resources => _resources.AsReadOnly();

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
        /// Parameterless constructor required by EF Core.
        /// </summary>
        public Dock() { }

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

        /// <summary>
        /// Updates the dock name.
        /// </summary>
        public void UpdateName(Name newName)
        {
            Name = newName ?? throw new ArgumentNullException(nameof(newName));
        }

        /// <summary>
        /// Updates dock dimensions and constraints in meters.
        /// </summary>
        public void UpdateDimensions(float lengthM, float depthM, float maxDraftM)
            => SetDimensions(lengthM, depthM, maxDraftM);

        /// <summary>
        /// Updates the dock location.
        /// </summary>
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

        /// <summary>
        /// Adds a vessel type to the allowed list if not already present.
        /// </summary>
        public void AddAllowedVesselType(VesselType type)
        {
            ArgumentNullException.ThrowIfNull(type);
            if (AllowedVesselTypes.Any(t => t.Id.Equals(type.Id))) return;
            AllowedVesselTypes.Add(type);
        }

        /// <summary>
        /// Removes a vessel type from the allowed list.
        /// </summary>
        public void RemoveAllowedVesselType(VesselType type)
        {
            if (type is null) return;
            AllowedVesselTypes.RemoveAll(t => t.Id.Equals(type.Id));
        }

        /// <summary>
        /// Replaces the entire list of allowed vessel types with unique entries.
        /// </summary>
        public void ReplaceAllowedVesselTypes(List<VesselType> types)
        {
            ArgumentNullException.ThrowIfNull(types);

            if (types.Any(t => t is null))
                throw new ArgumentException("Allowed vessel type list cannot contain nulls.", nameof(types));

            AllowedVesselTypes.Clear();
            AllowedVesselTypes.AddRange(types.DistinctBy(t => t.Id));
        }

        /// <summary>
        /// Checks whether a given vessel type can be accommodated.
        /// </summary>
        public bool CanAccommodate(VesselType type)
        {
            ArgumentNullException.ThrowIfNull(type);
            return AllowedVesselTypes.Any(t => t.Id == type.Id);
        }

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
        /// Removes all resources of a specific ResourceType.
        /// </summary>
        public void RemoveResource(ResourceType type)
        {
            _resources.RemoveAll(r => r.ResourceType == type);
        }

        /// <summary>
        /// Internal helper for validating and setting dock dimensions.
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
        /// Returns a string representation of the dock with its key properties.
        /// </summary>
        public override string ToString()
            => $"{Id.AsString()} - {Name} [{Availability}] | {LengthM}m x {DepthM}m depth, max draft {MaxDraftM}m @ {Location} " +
               $"{(UnavailabilityWindow != null ? $"| Unavailable: {UnavailabilityWindow}" : "")}";
    }
}