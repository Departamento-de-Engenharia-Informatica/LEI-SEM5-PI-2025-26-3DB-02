using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public class VesselDto
    {
        public IMO Imo { get; private set; }
        public Name Name { get; private set; }
        public string Description { get; private set; }
        public VesselType VesselType { get; private set; }
        public bool Active { get; private set; }

        public VesselDto(IMO imo, Name name, string description, VesselType vesselType, bool active = true)
        {
            Imo = imo ?? throw new ArgumentNullException(nameof(imo));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Description = description ?? throw new ArgumentNullException(nameof(description));
            VesselType = vesselType ?? throw new ArgumentNullException(nameof(vesselType));
            Active = active;
        }

        /// <summary>
        /// Convenience constructor to create a DTO directly from a Vessel entity
        /// </summary>
        public VesselDto(Vessel vessel)
        {
            if (vessel == null) throw new ArgumentNullException(nameof(vessel));

            Imo = vessel.Id;
            Name = vessel.Name;
            Description = vessel.Description;
            VesselType = vessel.VesselType;
            Active = true;
        }
    }
}