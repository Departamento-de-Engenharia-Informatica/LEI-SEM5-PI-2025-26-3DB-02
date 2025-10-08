using System;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Represents a specific vessel registered in the port system.
    /// - Aggregate Root identified by its IMO number (ID).
    /// - Includes a human-readable name, description and vessel type.
    /// </summary>
    public sealed class Vessel : AggregateRoot<IMO>
    {
        /// <summary>
        /// Official vessel name (e.g., "Ever Given", "MSC Zoe").
        /// </summary>
        public Name Name { get; private set; }

        /// <summary>
        /// Human-readable description (can include details like year, flag, or purpose).
        /// </summary>
        public string Description { get; private set; }

        /// <summary>
        /// The type/class of this vessel (e.g., Container Ship, Tanker, Ro-Ro).
        /// </summary>
        public VesselType VesselType { get; private set; }

        /// <summary>
        /// Protected constructor for EF Core / ORM materialization.
        /// </summary>
        protected Vessel() { }

        /// <summary>
        /// Creates a new vessel with the specified identity, name, description, and type.
        /// </summary>
        /// <param name="imo">IMO number (unique vessel identity).</param>
        /// <param name="name">Official vessel name.</param>
        /// <param name="description">Optional descriptive text about the vessel.</param>
        /// <param name="vesselType">The vessel's classification/type.</param>
        public Vessel(IMO imo, Name name, string description, VesselType vesselType) : base(imo)
        {
            if (imo is null) throw new ArgumentNullException(nameof(imo), "Vessel must have a valid IMO number.");
            Name = name ?? throw new ArgumentNullException(nameof(name), "Vessel must have a name.");

            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));

            Description = description.Trim();
            VesselType = vesselType ?? throw new ArgumentNullException(nameof(vesselType), "Vessel type is required.");
        }

        /// <summary>
        /// Updates the vessel's name.
        /// </summary>
        public void UpdateName(Name newName)
        {
            Name = newName ?? throw new ArgumentNullException(nameof(newName));
        }

        /// <summary>
        /// Updates the vessel's description.
        /// </summary>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));

            Description = newDescription.Trim();
        }

        /// <summary>
        /// Updates the vessel type.
        /// </summary>
        public void UpdateVesselType(VesselType newVesselType)
        {
            VesselType = newVesselType ?? throw new ArgumentNullException(nameof(newVesselType));
        }

        /// <summary>
        /// Returns a readable string representation of the vessel.
        /// </summary>
        public override string ToString()
            => $"{Name} ({Id}) - {Description} [{VesselType}]";
    }
}