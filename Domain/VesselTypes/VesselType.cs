using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselTypes
{
    /// <summary>
    /// Represents a type of vessel (e.g., Container Ship, Tanker, Ro-Ro, etc.).
    /// - Aggregate Root in the Vessel domain.
    /// - Identity is the Name (inherited as ID).
    /// </summary>
    public class VesselType : AggregateRoot<Name>
    {
        /// <summary>
        /// Human-readable description of this vessel type.
        /// </summary>
        public string Description { get; private set; }

        /// <summary>
        /// Physical dimensions of this vessel type.
        /// </summary>
        public VesselDimension Dimension { get; private set; }

        /// <summary>
        /// Maximum container capacity (in TEUs) – EF Core owned type.
        /// </summary>
        public TeuCapacity MaxCapacity { get; set; }

        /// <summary>
        /// Protected constructor for EF Core / serialization.
        /// </summary>
        protected VesselType() { }

        /// <summary>
        /// Creates a new VesselType with validation.
        /// </summary>
        private VesselType(Name id, string description, VesselDimension dimension, TeuCapacity maxCapacity)
            : base(id)
        {
            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));

            Description = description.Trim();
            Dimension = dimension ?? throw new ArgumentNullException(nameof(dimension));
            MaxCapacity = maxCapacity ?? throw new ArgumentNullException(nameof(maxCapacity));
        }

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
        /// Returns a string representation for debugging/logging.
        /// </summary>
        public override string ToString()
            => $"{Id} - {Description} | {Dimension} | {MaxCapacity}";
    }
}
