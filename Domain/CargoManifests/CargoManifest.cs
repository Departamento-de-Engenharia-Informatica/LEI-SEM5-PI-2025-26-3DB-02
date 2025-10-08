using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.CargoManifests.Containers;

namespace APBA_PortManagementAPI.Domain.CargoManifests
{
    /// <summary>
    /// CargoManifest aggregate root.
    /// - Represents all cargo loaded on a vessel for a specific visit.
    /// - Identified by a strong-typed string ID.
    /// - Includes cargo type and a list of containers.
    /// </summary>
    public sealed class CargoManifest : AggregateRoot<StringId<CargoManifest>>
    {
        /// <summary>
        /// Human-readable description of the cargo manifest.
        /// </summary>
        public string Description { get; private set; } = string.Empty;

        /// <summary>
        /// Type of cargo (used for safety, handling and policy decisions).
        /// </summary>
        public CargoType CargoType { get; private set; }

        /// <summary>
        /// Internal list of containers in this manifest.
        /// </summary>
        private readonly List<Container> _containers = new();

        /// <summary>
        /// Read-only access to containers.
        /// </summary>
        public IReadOnlyCollection<Container> Containers => _containers.AsReadOnly();

        /// <summary>
        /// Protected constructor for EF Core / ORM.
        /// </summary>
        protected CargoManifest() { }

        /// <summary>
        /// Creates a new CargoManifest with validation.
        /// </summary>
        public CargoManifest(StringId<CargoManifest> id, string description, CargoType cargoType)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));

            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));

            Description = description.Trim();
            CargoType = cargoType;
        }

        /// <summary>
        /// Factory method to create a new instance from a raw string ID.
        /// </summary>
        public static CargoManifest Create(string id, string description, CargoType cargoType)
            => new(new StringId<CargoManifest>(id), description, cargoType);

        // ------------------- Containers -------------------

        /// <summary>
        /// Adds a container to this manifest.
        /// </summary>
        public void AddContainer(Container container)
        {
            if (container is null) throw new ArgumentNullException(nameof(container));
            if (_containers.Any(c => c.Id.Equals(container.Id)))
                throw new InvalidOperationException($"Container '{container.Id.AsString()}' already exists.");
            _containers.Add(container);
        }

        /// <summary>
        /// Removes a container by its ID.
        /// </summary>
        public void RemoveContainer(ContainerId containerId)
            => _containers.RemoveAll(c => c.Id.Equals(containerId));

        /// <summary>
        /// Replaces the entire container list with a new collection.
        /// </summary>
        public void ReplaceContainers(IEnumerable<Container> containers)
        {
            if (containers is null) throw new ArgumentNullException(nameof(containers));
            var list = containers.ToList();

            if (list.Any(c => c is null))
                throw new ArgumentException("Container list cannot contain null elements.", nameof(containers));

            if (list.GroupBy(c => c.Id).Any(g => g.Count() > 1))
                throw new ArgumentException("Duplicate container IDs are not allowed.", nameof(containers));

            _containers.Clear();
            _containers.AddRange(list);
        }

        // ------------------- Metadata -------------------

        /// <summary>
        /// Updates the cargo manifest description.
        /// </summary>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));
            Description = newDescription.Trim();
        }

        /// <summary>
        /// Updates the cargo type (e.g., after reclassification).
        /// </summary>
        public void UpdateCargoType(CargoType newCargoType) => CargoType = newCargoType;

        // ------------------- Business Rules -------------------

        /// <summary>
        /// Checks if the manifest contains dangerous or hazardous cargo.
        /// </summary>
        public bool IsDangerousOrHazardous()
            => CargoType == CargoType.Dangerous || CargoType == CargoType.Hazmat;

        /// <summary>
        /// Returns a string representation for logging/debugging.
        /// </summary>
        public override string ToString()
            => $"{Id.AsString()} - {Description} [{CargoType}] | Containers: {_containers.Count}";
    }
}