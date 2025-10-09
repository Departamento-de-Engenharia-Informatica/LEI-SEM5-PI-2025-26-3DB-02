using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselTypes
{
    public class VesselTypeDto
    {
        public string FirstName { get; set; }  // for Name value object
        public string LastName { get; set; }   // for Name value object
        public string Id { get; set; }         // string representation of Name Id
        public string Description { get; set; }
        public VesselDimension Dimension { get; set; }
        public float MaxCapacity { get; set; } // raw float, maps to TeuCapacity in domain

        public VesselTypeDto() { }

        public VesselTypeDto(string firstName, string lastName, string id, string description, VesselDimension dimension, float maxCapacity)
        {
            FirstName = firstName;
            LastName = lastName;
            Id = id;
            Description = description;
            Dimension = dimension;
            MaxCapacity = maxCapacity;
        }
    }
}