using APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.CargoManifests
{
    /// <summary>
    /// CargoManifest aggregate root.
    /// - Represents all cargo loaded on a vessel for a specific visit.
    /// - Identified by a strong-typed string ID.
    /// - Includes cargo type and a list of containers.
    /// </summary>
    public sealed class CargoManifest : IAggregateRoot<StringId<CargoManifest>>
    {
        /// <summary>Aggregate identifier.</summary>
        public StringId<CargoManifest> Id { get; private set; }

        /// <summary>Human-readable description of the cargo manifest.</summary>
        public string Description { get; set; }

        /// <summary>Type of cargo (used for safety, handling and policy decisions).</summary>
        public CargoType CargoType { get; set; }

        /// <summary>Internal list of containers in this manifest.</summary>
        public readonly List<Container> Containers = new();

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
        /// Initializes a new instance of the <see cref="CargoManifest"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private CargoManifest() { } // For ORM
        
        /// <summary>
        /// Factory method to create a new instance from a raw string ID.
        /// </summary>
        public static CargoManifest Create(string id, string description, CargoType cargoType)
            => new(new StringId<CargoManifest>(id), description, cargoType);

        // ------------------- Containers -------------------

        /// <summary>Adds a container to this manifest.</summary>
        public void AddContainer(Container container)
        {
            ArgumentNullException.ThrowIfNull(container);
            if (Containers.Any(c => c.Id.Equals(container.Id)))
                throw new InvalidOperationException($"Container '{container.Id.AsString()}' already exists.");
            Containers.Add(container);
        }

        /// <summary>Removes a container by its ID.</summary>
        public void RemoveContainer(ContainerId containerId)
            => Containers.RemoveAll(c => c.Id.Equals(containerId));

        /// <summary>Replaces the entire container list with a new collection.</summary>
        public void ReplaceContainers(IEnumerable<Container> containers)
        {
            ArgumentNullException.ThrowIfNull(containers);
            var list = containers.ToList();

            if (list.Any(c => c is null))
                throw new ArgumentException("Container list cannot contain null elements.", nameof(containers));

            if (list.GroupBy(c => c.Id).Any(g => g.Count() > 1))
                throw new ArgumentException("Duplicate container IDs are not allowed.", nameof(containers));

            Containers.Clear();
            Containers.AddRange(list);
        }

        // ------------------- Metadata -------------------

        /// <summary>Updates the cargo manifest description.</summary>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));
            Description = newDescription.Trim();
        }

        /// <summary>Updates the cargo type (e.g., after reclassification).</summary>
        public void UpdateCargoType(CargoType newCargoType)
            => CargoType = newCargoType;

        // ------------------- Business Rules -------------------

        /// <summary>Checks if the manifest contains dangerous or hazardous cargo.</summary>
        public bool IsDangerousOrHazardous()
            => CargoType is CargoType.Dangerous or CargoType.Hazmat;

        /// <summary>Returns a string representation for logging/debugging.</summary>
        public override string ToString()
            => $"{Id.AsString()} - {Description} [{CargoType}] | Containers: {Containers.Count}";
    }
}