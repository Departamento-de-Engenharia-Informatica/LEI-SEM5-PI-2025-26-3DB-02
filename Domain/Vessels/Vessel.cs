using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Represents a specific vessel registered in the port system.
    /// - Aggregate Root identified by its IMO number (ID)
    /// - Contains a name, description and vessel type
    /// </summary>
    public sealed class Vessel : IAggregateRoot<Imo>
    {
        /// <summary>Aggregate identifier (IMO number).</summary>
        public Imo Id { get; private set; }

        /// <summary>Official vessel name (e.g., "Ever Given").</summary>
        public Name Name { get; private set; }

        /// <summary>Human-readable description.</summary>
        public string Description { get; private set; }

        /// <summary>Vessel classification/type (e.g., Container Ship).</summary>
        public VesselType VesselType { get; private set; }
        
        /// <summary>
        /// Creates a new vessel with the specified identity, name, description, and type.
        /// </summary>
        /// <param name="imo">IMO number (unique vessel identity).</param>
        /// <param name="name">Official vessel name.</param>
        /// <param name="description">Descriptive text about the vessel.</param>
        /// <param name="vesselType">Vessel classification/type.</param>
        /// <exception cref="ArgumentNullException">Thrown when required parameters are null.</exception>
        /// <exception cref="ArgumentException">Thrown when description is empty.</exception>
        public Vessel(Imo imo, Name name, string description, VesselType vesselType)
        {
            Id = imo ?? throw new ArgumentNullException(nameof(imo), "Vessel must have a valid IMO number.");
            Name = name ?? throw new ArgumentNullException(nameof(name), "Vessel must have a name.");
            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));
            Description = description.Trim();
            VesselType = vesselType ?? throw new ArgumentNullException(nameof(vesselType), "Vessel type is required.");
        }
        
        /// <summary>
        /// Initializes a new instance of the <see cref="Vessel"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private Vessel() { } // For ORM

        /// <summary>Updates the vessel's name.</summary>
        public void ChangeName(Name newName)
        {
            Name = newName ?? throw new ArgumentNullException(nameof(newName));
        }

        /// <summary>Updates the vessel's description.</summary>
        public void ChangeDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));
            Description = newDescription.Trim();
        }

        /// <summary>Updates the vessel type.</summary>
        public void ChangeVesselType(VesselType newVesselType)
        {
            VesselType = newVesselType ?? throw new ArgumentNullException(nameof(newVesselType));
        }

        /// <summary>Readable string representation of the vessel.</summary>
        public override string ToString() => $"{Name} ({Id}) - {Description} Type: [{VesselType}]";
    }
}