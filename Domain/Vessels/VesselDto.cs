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
        public int Imo { get; set; }                     // just an integer
        
        public string FirstName { get; set; }           // Name split
        
        public string LastName { get; set; }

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
        public VesselDto(int imo, string firstName, string lastName, string description, VesselType vesselType)
        {
            Imo = imo;
            FirstName = firstName ?? throw new ArgumentNullException(nameof(firstName));
            LastName = lastName ?? throw new ArgumentNullException(nameof(lastName));
            Description = description ?? throw new ArgumentNullException(nameof(description));
            VesselType = vesselType ?? throw new ArgumentNullException(nameof(vesselType));
        }

        /// <summary>
        /// Initializes a new VesselDto from a domain Vessel entity.
        /// Maps domain objects to primitives for API.
        /// </summary>
        public VesselDto(Vessel vessel)
        {
            if (vessel == null) throw new ArgumentNullException(nameof(vessel));

            Imo = int.Parse(vessel.Id.EntityID);                     // convert Imo to int
            FirstName = vessel.Name.FirstName;           // Name -> first/last
            LastName = vessel.Name.LastName;
            Description = vessel.Description;
            VesselType = vessel.VesselType;
        }
    }
}