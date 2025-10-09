using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public class VesselDto
    {
        public Guid Id { get; set; }
        public IMO Imo { get; set; }
        public string Description { get;  private set; }

        public VesselType VesselType { get;  private set; }
        public bool Active{ get;  private set; }


        public VesselDto(Guid Id, IMO imo, string description, VesselType vesselType)
        {
            this.Id = Id;
            
            if (imo == null)
                throw new Exception("Every product requires a category.");
            
            Imo = imo;
            Description = description;
            VesselType = vesselType;
            Active = true;
        }
    }
}