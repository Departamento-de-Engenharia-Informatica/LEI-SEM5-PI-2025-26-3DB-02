using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;

namespace APBA_PortManagementAPI.Domain.Entities
{
    /// <summary>
    /// Dock aggregate.
    /// - Strongly-typed string ID (Code)
    /// - Name (EntityId), Location (Value Object)
    /// - Physical constraints: length, depth and max draft (meters)
    /// - Availability state and a collection of resources (e.g., cranes, trucks)
    /// </summary>
    public sealed class Dock : AggregateRoot<StringId<Dock>>
    {
        /// <summary>
        /// Unique identifier of the dock (e.g., "B01", "Q7", "DCK-01").
        /// </summary>
        public StringId<Dock> Id { get; protected set; } = null!;

        /// <summary>
        /// Convenience property to expose the dock code as string.
        /// </summary>
        public string Code => Id.AsString();

        /// <summary>
        /// Human-friendly dock name (EntityId) — e.g., "Main Berth".
        /// </summary>
        public Name Name { get; private set; }

        /// <summary>
        /// Dock length in meters.
        /// </summary>
        public float LengthM { get; private set; }

        /// <summary>
        /// Water depth at the berth (meters).
        /// </summary>
        public float DepthM { get; private set; }

        /// <summary>
        /// Maximum allowed draft for vessels (meters).
        /// </summary>
        public float MaxDraftM { get; private set; }

        /// <summary>
        /// Physical location inside the port (terminal + berth).
        /// </summary>
        public Location Location { get; private set; }

        /// <summary>
        /// Current operational availability of the dock.
        /// </summary>
        public AvailabilityType Availability { get; private set; }

        /// <summary>
        /// Resources available at this dock (no duplicate types).
        /// </summary>
        private readonly List<Resource.Resource> _resources = new();
        public IReadOnlyCollection<Resource.Resource> Resources => _resources.AsReadOnly();

        /// <summary>
        /// List of vessel types allowed to dock here.
        /// </summary>
        private readonly List<VesselType> _allowedVesselTypes = new();
        public IReadOnlyCollection<VesselType> AllowedVesselTypes => _allowedVesselTypes.AsReadOnly();
        
        /// <summary>
        /// Protected constructor for ORM / EF Core.
        /// </summary>
        protected Dock() { }

        /// <summary>
        /// Creates a new Dock with validation (basic constructor).
        /// Availability defaults to AVAILABLE and resources start empty.
        /// </summary>
        public Dock(
            StringId<Dock> id,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location)
        {
            Id       = id     ?? throw new ArgumentNullException(nameof(id));
            Name     = name   ?? throw new ArgumentNullException(nameof(name));
            Location = location ?? throw new ArgumentNullException(nameof(location));

            SetDimensions(lengthM, depthM, maxDraftM);
            SetAvailability(AvailabilityType.Active);
        }

        /// <summary>
        /// Creates a new Dock with explicit availability and initial resources.
        /// </summary>
        public Dock(
            StringId<Dock> id,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location,
            AvailabilityType availability,
            IEnumerable<Resource.Resource>? resources)
            : this(id, name, lengthM, depthM, maxDraftM, location)
        {
            SetAvailability(availability);

            // if (resources is not null)
                // ReplaceResources(resources);
        }

        /// <summary>
        /// Factory when you have a raw string code.
        /// </summary>
        public static Dock Create(
            string code,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location,
            AvailabilityType availability = AvailabilityType.Active,
            IEnumerable<Resource.Resource>? resources = null)
            => new(new StringId<Dock>(code), name, lengthM, depthM, maxDraftM, location, availability, resources);

        // ----------------- Mutations (Name / Dimensions / Location / Availability) -----------------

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
        /// </summary>
        public void SetAvailability(AvailabilityType availability)
        {
            Availability = availability;
        }

        // ----------------- Vessel type management -----------------

        /// <summary>
        /// Adds a vessel type that is allowed to dock here (ignores duplicates).
        /// </summary>
        public void AddAllowedVesselType(VesselType type)
        {
            if (type is null) throw new ArgumentNullException(nameof(type));
            if (_allowedVesselTypes.Any(t => t.Id == type.Id)) return; // avoid duplicates
            _allowedVesselTypes.Add(type);
        }

        /// <summary>
        /// Removes a vessel type from the allowed list.
        /// </summary>
        public void RemoveAllowedVesselType(VesselType type)
        {
            if (type is null) return;
            _allowedVesselTypes.RemoveAll(t => t.Id == type.Id);
        }

        /// <summary>
        /// Replaces the full list of allowed vessel types.
        /// </summary>
        public void SetAllowedVesselTypes(IEnumerable<VesselType> types)
        {
            if (types is null) throw new ArgumentNullException(nameof(types));

            var list = types.ToList();
            if (list.Any(t => t is null))
                throw new ArgumentException("Allowed vessel type list cannot contain nulls.", nameof(types));

            _allowedVesselTypes.Clear();
            _allowedVesselTypes.AddRange(list.DistinctBy(t => t.Id));
        }

        /// <summary>
        /// Checks if a given vessel type is allowed to dock here.
        /// </summary>
        public bool CanAccommodate(VesselType type)
        {
            if (type is null) throw new ArgumentNullException(nameof(type));
            return _allowedVesselTypes.Any(t => t.Id == type.Id);
        }
        
        // ----------------- Resource management -----------------

        /*
        /// <summary>
        /// Adds a new resource type or increases its quantity if it already exists.
        /// Example: AddOrIncreaseResource("CRANE", 2).
        /// </summary>
        public void AddOrIncreaseResource(string type, int quantity)
        {
            if (string.IsNullOrWhiteSpace(type))
                throw new ArgumentException("Resource type is required.", nameof(type));
            if (quantity <= 0)
                throw new ArgumentException("Quantity must be positive.", nameof(quantity));

            var key = NormalizeKey(type);

            var existing = _resources.FirstOrDefault(r => r.Type == key);
            if (existing is null)
            {
                _resources.Add(new Resource.Resource(key, quantity));
            }
            else
            {
                var newQty = existing.Quantity + quantity;
                ReplaceResource(new Resource.Resource(key, newQty));
            }
        }

        /// <summary>
        /// Sets an exact quantity for a resource type (0 removes it).
        /// Example: SetResourceQuantity("TRUCK", 0) removes TRUCK from the list.
        /// </summary>
        public void SetResourceQuantity(string type, int quantity)
        {
            if (string.IsNullOrWhiteSpace(type))
                throw new ArgumentException("Resource type is required.", nameof(type));
            if (quantity < 0)
                throw new ArgumentException("Quantity cannot be negative.", nameof(quantity));

            var key = NormalizeKey(type);

            if (quantity == 0)
            {
                _resources.RemoveAll(r => r.Type == key);
                return;
            }

            ReplaceResource(new Resource.Resource(key, quantity));
        }

        /// <summary>
        /// Replaces the entire resource list (no duplicate types allowed).
        /// </summary>
        public void ReplaceResources(IEnumerable<Resource.Resource> resources)
        {
            if (resources is null)
                throw new ArgumentNullException(nameof(resources));

            var list = resources.ToList();
            if (list.Count == 0)
            {
                _resources.Clear();
                return;
            }

            if (list.Any(r => r is null))
                throw new ArgumentException("Resources cannot contain nulls.", nameof(resources));

            if (list.GroupBy(r => r.Type).Any(g => g.Count() > 1))
                throw new ArgumentException("Duplicate resource types are not allowed.", nameof(resources));

            _resources.Clear();
            _resources.AddRange(list.Select(r => new Resource.Resource(NormalizeKey(r.Type), r.Quantity)));
        }

        /// <summary>
        /// Removes a resource by type (no-op if not found).
        /// </summary>
        public void RemoveResource(string type)
        {
            if (string.IsNullOrWhiteSpace(type)) return;
            var key = NormalizeKey(type);
            _resources.RemoveAll(r => r.Type == key);
        }
        
        /// <summary>
        /// Replaces or inserts a single resource atomically.
        /// </summary>
        private void ReplaceResource(Resource.Resource resource)
        {
            _resources.RemoveAll(r => r.Type == resource.Type);
            _resources.Add(resource);
        }
        
        */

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
        /// Normalizes a resource key to a canonical form (trim + upper).
        /// </summary>
        private static string NormalizeKey(string type) => type.Trim().ToUpperInvariant();

        /// <summary>
        /// String representation for a Dock.
        /// </summary>
        public override string ToString()
            =>
                $"{Code} - {Name} [{Availability}] | {LengthM}m, depth {DepthM}m, max draft {MaxDraftM}m @ {Location} | ";
        // $"resources: {string.Join(", ", _resources.Select(r => $"{r.Type} x{r.Quantity}"))}";
    }
}
