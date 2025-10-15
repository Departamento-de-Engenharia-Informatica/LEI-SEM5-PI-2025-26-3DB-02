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
        public Imo Id { get; set; }

        /// <summary>
        /// The vessel's name.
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
        /// Initializes a new instance of VesselDto from primitives.
        /// </summary>
        public VesselDto(Imo imo, Name name, string description, VesselType vesselType)
        {
            Id = imo;
            Name = name;
            Description = description;
            VesselType = vesselType;
        }
    }
}
