using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.CargoManifest
{
    /// <summary>
    /// Represents a cargo manifest for a vessel visit.
    /// - Aggregate entity that lists cargo carried by a vessel.
    /// - Identified by a unique string ID (e.g., "CM-2025-001").
    /// - Includes a cargo type to indicate handling requirements and risk level.
    /// </summary>
    public sealed class CargoManifest : AggregateRoot<StringId<CargoManifest>>
    {
        /// <summary>
        /// Unique manifest ID (e.g., "CM-2025-001").
        /// </summary>
        public StringId<CargoManifest> Id { get; private set; } = null!;

        /// <summary>
        /// Human-readable description of the cargo manifest.
        /// </summary>
        public string Description { get; private set; } = string.Empty;

        /// <summary>
        /// Type of cargo carried (e.g., GENERAL, DANGEROUS, HAZMAT, etc.).
        /// This is used for determining handling, security, and operational policies.
        /// </summary>
        public CargoType CargoType { get; private set; }

        /// <summary>
        /// Protected constructor for ORM / EF Core.
        /// </summary>
        protected CargoManifest()
        {
        }

        /// <summary>
        /// Creates a new cargo manifest with validation.
        /// </summary>
        /// <param name="id">Unique manifest identifier.</param>
        /// <param name="description">Description of the cargo manifest.</param>
        /// <param name="cargoType">Type of cargo contained in this manifest.</param>
        public CargoManifest(StringId<CargoManifest> id, string description, CargoType cargoType)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));

            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));

            Description = description.Trim();
            CargoType = cargoType;
        }

        /// <summary>
        /// Factory method when only a string ID is available.
        /// </summary>
        public static CargoManifest Create(string id, string description, CargoType cargoType)
            => new(new StringId<CargoManifest>(id), description, cargoType);

        /// <summary>
        /// Updates the manifest description.
        /// </summary>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));

            Description = newDescription.Trim();
        }

        /// <summary>
        /// Updates the cargo type (e.g., if cargo is reclassified or changed).
        /// </summary>
        public void UpdateCargoType(CargoType newCargoType)
        {
            CargoType = newCargoType;
        }

        /// <summary>
        /// Checks whether the cargo type is considered hazardous or dangerous.
        /// This is useful for enforcing security policies in VesselVisit.
        /// </summary>
        public bool IsDangerousOrHazardous()
        {
            return CargoType == CargoType.Dangerous || CargoType == CargoType.Hazmat;
        }

        /// <summary>
        /// String representation for a cargo manifest.
        /// </summary>
        public override string ToString()
            => $"{Id.AsString()} - {Description} [{CargoType}]";
    }
}