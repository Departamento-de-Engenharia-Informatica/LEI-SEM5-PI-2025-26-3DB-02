using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.Nested
{
    public class CreateShippingAgentRepDto
    {
        public CitizenId CitizenId { get;  }
        public Name Name { get;  }
        public String Nationality { get; }
        
        public ScalingRequestDto ScalingRequest { get;  }
        
        public ShippingAgentOrgDto Org { get;  }


        public CreateShippingAgentRepDto(
            CitizenId citizenId,
            Name name,
            String nationality,
            ScalingRequestDto scalingRequest,
            ShippingAgentOrgDto org)
        {
            CitizenId = citizenId;
            Name = name;
            Nationality = nationality;  
            ScalingRequest = scalingRequest;
            Org = org;
        }
    }
    
    
}