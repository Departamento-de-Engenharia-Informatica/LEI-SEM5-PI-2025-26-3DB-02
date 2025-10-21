using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.Nested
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