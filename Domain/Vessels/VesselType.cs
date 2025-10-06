using System;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public class VesselType
    {
        public Name Name { get; private set; }
        public String Id { get; private set; }
        public String Description { get; private set; }
        
        
        
        public VesselType(Name name, String id, String description) 
        {
            if (name == null)
                throw new Exception("Name cannot be null");
            
            Name = name;
            Id = id;
            Description = description;
        }
    }
}

