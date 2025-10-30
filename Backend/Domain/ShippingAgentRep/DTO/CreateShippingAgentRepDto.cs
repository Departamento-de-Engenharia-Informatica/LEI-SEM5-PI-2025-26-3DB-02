using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.DTO
{
    public class CreateShippingAgentRepDto
    {
        public string CitizenId { get; private set; }
        public Name Name { get; private set; }
        public string Nationality { get; private set; }
        
        public ScalingRequestDto ScalingRequest { get; private set; }
        
        public string Org { get; private set; }


        public CreateShippingAgentRepDto(
            string citizenId,
            Name name,
            string nationality,
            ScalingRequestDto scalingRequest,
            string org)
        {
            CitizenId = citizenId;
            Name = name;
            Nationality = nationality;  
            ScalingRequest = scalingRequest;
            Org = org;
        }
    }
    
    
}