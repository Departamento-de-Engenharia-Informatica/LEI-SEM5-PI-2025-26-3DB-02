using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Data Transfer Object (DTO) representing a vessel within the port management system.
    /// </summary>
    /// <remarks>
    /// This DTO encapsulates essential information about a vessel, including its IMO number,
    /// name, description, vessel type, and active status.  
    /// It can be instantiated manually or directly from a domain <see cref="Vessel"/> entity.
    /// </remarks>
    public class VesselDto
    {
        /// <summary>
        /// The International Maritime Organization (IMO) number uniquely identifying the vessel.
        /// </summary>
        public Imo Imo { get; private set; }

        /// <summary>
        /// The vessel’s full name.
        /// </summary>
        public Name Name { get; private set; }

        /// <summary>
        /// A short description of the vessel (e.g., purpose, characteristics, or notes).
        /// </summary>
        public string Description { get; private set; }

        /// <summary>
        /// The vessel type to which this vessel belongs (e.g., Container Ship, Oil Tanker).
        /// </summary>
        public VesselType VesselType { get; private set; }

        /// <summary>
        /// Indicates whether the vessel is currently active in the system.
        /// </summary>
        public bool Active { get; private set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselDto"/> class.
        /// </summary>
        /// <param name="imo">The IMO number of the vessel.</param>
        /// <param name="name">The vessel’s name.</param>
        /// <param name="description">A textual description of the vessel.</param>
        /// <param name="vesselType">The type of vessel (domain entity).</param>
        /// <param name="active">Optional flag indicating if the vessel is active (default: true).</param>
        /// <exception cref="ArgumentNullException">Thrown when any required argument is null.</exception>
        public VesselDto(Imo imo, Name name, string description, VesselType vesselType, bool active = true)
        {
            Imo = imo ?? throw new ArgumentNullException(nameof(imo));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Description = description ?? throw new ArgumentNullException(nameof(description));
            VesselType = vesselType ?? throw new ArgumentNullException(nameof(vesselType));
            Active = active;
        }

        /// <summary>
        /// Initializes a new <see cref="VesselDto"/> instance directly from a domain <see cref="Vessel"/> entity.
        /// </summary>
        /// <param name="vessel">The <see cref="Vessel"/> domain entity.</param>
        /// <exception cref="ArgumentNullException">Thrown when the provided vessel is null.</exception>
        public VesselDto(Vessel vessel)
        {
            ArgumentNullException.ThrowIfNull(vessel);
            Imo = vessel.Id;
            Name = vessel.Name;
            Description = vessel.Description;
            VesselType = vessel.VesselType;
            Active = true;
        }
    }
}