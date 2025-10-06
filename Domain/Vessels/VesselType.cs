using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Represents a type of vessel (e.g., Container Ship, Tanker, Ro-Ro, etc.)
    /// - Aggregate Root in the Vessel domain.
    /// - Identified by a Name (EntityId).
    /// </summary>
    public class VesselType : AggregateRoot<Name>
    {
        /// <summary>
        /// Unique identifier of the vessel type (EntityId inherited from Name).
        /// </summary>
        public Name Name { get; protected set; }

        /// <summary>
        /// Short code or reference ID (e.g., "CNT-01").
        /// </summary>
        public string Id { get; private set; }

        /// <summary>
        /// Human-readable description of this vessel type.
        /// </summary>
        public string Description { get; private set; }

        /// <summary>
        /// Physical dimensions of this vessel type.
        /// </summary>
        public VesselDimension Dimension { get; private set; }

        /// <summary>
        /// Maximum container capacity (in TEUs).
        /// </summary>
        public TEUCapacity maxCapacity { get; private set; }

        /// <summary>
        /// Protected constructor for ORM / EF Core.
        /// </summary>
        protected VesselType() { }

        /// <summary>
        /// Creates a new VesselType with validation.
        /// </summary>
        public VesselType(Name name, string code, string description, VesselDimension dimension, TEUCapacity maxCapacity)
        {
            if (string.IsNullOrWhiteSpace(code)) throw new ArgumentException("Code is required.", nameof(code));
            if (string.IsNullOrWhiteSpace(description)) throw new ArgumentException("Description is required.", nameof(description));
            Name = name;
            Id = code.Trim();
            Description = description.Trim();
            Dimension = dimension;
            this.maxCapacity = maxCapacity;
        }

        /// <summary>
        /// Factory method to create a new VesselType.
        /// </summary>
        public static VesselType Create(Name name, string code, string description, VesselDimension dimension, TEUCapacity capacity)
            => new(name, code, description, dimension, capacity);

        /// <summary>
        /// Updates the description if needed.
        /// </summary>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));

            Description = newDescription.Trim();
        }

        /// <summary>
        /// Returns a string representation for logging/debugging.
        /// </summary>
        public override string ToString()
            => $"{Name}: {Id} - {Description} | {Dimension} | {maxCapacity}";
    }
}