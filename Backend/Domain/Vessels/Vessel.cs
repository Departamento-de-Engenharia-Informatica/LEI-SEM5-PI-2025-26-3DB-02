using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;

namespace APBA_PortManagementAPI.Backend.Domain.Vessels
{
    /// <summary>
    /// Represents a specific vessel registered in the port system.
    /// - Aggregate Root identified by its IMO number (ID)
    /// - Contains a name, description, vessel type, priority, and operator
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

        /// <summary>Operational priority level.</summary>
        public VesselPriority Priority { get; private set; }

        /// <summary>Current operator of the vessel (value object).</summary>
        public Name Operator { get; private set; }
        
        public ShippingAgentOrg Owner { get; private set; }

        /// <summary>
        /// Creates a new vessel with the specified identity, name, description, type, priority, and operator.
        /// </summary>
        public Vessel(Imo imo, Name name, string description, VesselType vesselType, VesselPriority priority, Name op, ShippingAgentOrg owner)
        {
            Id = imo ?? throw new ArgumentNullException(nameof(imo));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Description = description ?? throw new ArgumentNullException(nameof(description));
            VesselType = vesselType ?? throw new ArgumentNullException(nameof(vesselType));
            Operator = op ?? throw new ArgumentNullException(nameof(op));
            Owner = owner ?? throw new ArgumentNullException(nameof(owner));
            Priority = priority;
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

        /// <summary>Changes the operational priority.</summary>
        public void ChangePriority(VesselPriority newPriority)
        {
            Priority = newPriority;
        }

        /// <summary>Changes the vessel operator.</summary>
        public void ChangeOperator(Name newOperator)
        {
            Operator = newOperator ?? throw new ArgumentNullException(nameof(newOperator));
        }
        
        /// <summary>Changes the vessel operator.</summary>
        public void ChangeOwner(ShippingAgentOrg newOwner)
        {
            Owner = newOwner ?? throw new ArgumentNullException(nameof(newOwner));
        }

        /// <summary>Readable string representation of the vessel.</summary>
        public override string ToString() =>
            $"{Name} ({Id}) - {Description} | Type: {VesselType} | Priority: {Priority} | Operator: {Operator} | Owner: {Owner.Id}"  ;
    }
}
