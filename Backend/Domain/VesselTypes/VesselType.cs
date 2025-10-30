using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Newtonsoft.Json;

namespace APBA_PortManagementAPI.Backend.Domain.VesselTypes
{
    /// <summary>
    /// Represents a type of vessel (e.g., Container Ship, Tanker, Ro-Ro, etc.).
    /// - Aggregate Root in the Vessel domain.
    /// - Identity is the Name.
    /// </summary>
    public sealed class VesselType : IAggregateRoot<Name>
    {
        /// <summary>Aggregate identifier (vessel type name).</summary>
        public Name Id { get; set; }

        /// <summary>Human-readable description of this vessel type.</summary>
        public string Description { get; private set; }

        /// <summary>Physical dimensions of this vessel type.</summary>
        public VesselDimension Dimension { get; private set; }

        /// <summary>Maximum container capacity (in TEUs).</summary>
        public TeuCapacity MaxCapacity { get; private set; }
        
        /// <summary>
        /// Creates a new VesselType with validation.
        /// </summary>
        [JsonConstructor]
        public VesselType(Name id, string description, VesselDimension dimension, TeuCapacity maxCapacity)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));

            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));

            Description = description.Trim();
            Dimension = dimension ?? throw new ArgumentNullException(nameof(dimension));
            MaxCapacity = maxCapacity ?? throw new ArgumentNullException(nameof(maxCapacity));
        }
                
        /// <summary>
        /// Initializes a new instance of the <see cref="VesselType"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private VesselType() { } // For ORM
        
        /// <summary>
        /// Factory method to create a new VesselType.
        /// </summary>
        public static VesselType Create(Name id, string description, VesselDimension dimension, TeuCapacity capacity)
            => new(id, description, dimension, capacity);

        /// <summary>
        /// Updates the vessel type description.
        /// </summary>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));

            Description = newDescription.Trim();
        }
        
        /// <summary>
        /// Updates the physical dimensions (length, width, height) of this vessel type.
        /// </summary>
        /// <param name="newDimension">The new dimension object containing updated values.</param>
        /// <exception cref="ArgumentNullException">Thrown when <paramref name="newDimension"/> is null.</exception>
        public void UpdateDimension(VesselDimension newDimension)
        {
            if (newDimension == null)
                throw new ArgumentNullException(nameof(newDimension), "New dimension cannot be null.");

            Dimension = newDimension;
        }

        /// <summary>
        /// Updates the maximum container capacity (in TEUs) of this vessel type.
        /// </summary>
        /// <param name="newCapacity">The new capacity object.</param>
        /// <exception cref="ArgumentNullException">Thrown when <paramref name="newCapacity"/> is null.</exception>
        /// <exception cref="ArgumentException">Thrown when <paramref name="newCapacity"/> is less than or equal to zero.</exception>
        public void UpdateMaxCapacity(TeuCapacity newCapacity)
        {
            if (newCapacity == null)
                throw new ArgumentNullException(nameof(newCapacity), "New capacity cannot be null.");

            if (newCapacity.Capacity <= 0)
                throw new ArgumentException("Maximum capacity must be greater than zero.", nameof(newCapacity));

            MaxCapacity = newCapacity;
        }

        /// <summary>
        /// Returns a string representation for debugging/logging.
        /// </summary>
        public override string ToString()
            => $"{Id} - {Description} | {Dimension} | {MaxCapacity}";
    }
}