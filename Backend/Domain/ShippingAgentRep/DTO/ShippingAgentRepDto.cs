using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO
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