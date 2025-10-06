using System;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public class Vessel : Entity<IMO>, IAggregateRoot
    {
        public IMO Imo { get; set; }
        public string Description { get;  private set; }

        public VesselType VesselType { get;  private set; }
        public bool Active{ get;  private set; }
        

        public Vessel(IMO imo, string description, VesselType vesselType)
        {
            if (imo == null)
                throw new Exception("Every product requires a category.");
            
            Imo = imo;
            Description = description;
            VesselType = vesselType;
            Active = true;
        }
        
        public void ChangeCategoryId(IMO imo)
        {
            if (!this.Active)
                throw new Exception("It is not possible to change the category of an inactive product.");
            if (imo == null)
                throw new Exception("Every product requires a category.");
            Imo = imo;;
        }
        
        public void ChangeDescription(string description)
        {
            if (!this.Active)
                throw new Exception("It is not possible to change the description to an inactive product.");
            this.Description = description;
        }
        
        public void ChangeVesselType(VesselType vesselType)
        {
            if (!this.Active)
                throw new Exception("It is not possible to change the vessel type of an inactive product.");
            this.VesselType = vesselType;
        }
        
        public void MarkAsInative()
        {
            this.Active = false;
        }
    }
}