using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public class CreatingVesselDto
    {
        public IMO Imo { get; set; }
        public string Description { get;  private set; }

        public VesselType VesselType { get;  private set; }
        public bool Active{ get;  private set; }

        public CreatingVesselDto() { }
        
        public CreatingVesselDto(IMO imo, string description, VesselType vesselType)
        {
            Imo = imo;
            Description = description;
            VesselType = vesselType;
        }
    }
}