using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.DTO
{
    public class ShippingAgentRepDto
    {
        public string CitizenId { get; set; }
        public Name Name { get; set; }
        public String Nationality { get; set; }
        
        public ScalingRequestDto ScalingRequest { get; set; }
        
        public TaxNumber Org { get; set; }

        public ShippingAgentRepDto(
            string citizenId,
            Name name,
            string nationality,
            ScalingRequestDto scalingRequest,
            TaxNumber org)
        {
            CitizenId = citizenId;
            Name = name;
            Nationality = nationality;  
            ScalingRequest = scalingRequest;
            Org = org;
                
        }
    }
}