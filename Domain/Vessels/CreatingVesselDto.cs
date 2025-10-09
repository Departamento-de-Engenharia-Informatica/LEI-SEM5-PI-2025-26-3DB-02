using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    public class CreatingVesselDto
    {
        public int Imo { get; }
        public string FirstName { get; }
        public string LastName { get; }
        public string Description { get; }
        public CreatingVesselTypeDto VesselType { get; }

        public CreatingVesselDto(int imo, string firstName, string lastName, string description, CreatingVesselTypeDto vesselType)
        {
            Imo = imo ;
            FirstName = firstName;
            LastName = lastName;
            Description = description;
            VesselType = vesselType;
        }
    }
}