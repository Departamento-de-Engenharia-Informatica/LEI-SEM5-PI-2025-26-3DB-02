using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ShippingAgent;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO
{
    public class CreateShippingAgentOrgDto
    {
        public TaxNumber TaxNumber { get;}
        public Name Name { get;  }
        public Address Address { get;  }
        
        public List<VesselDto>? Vessels { get; set; }
        public List<ShippingAgentRepDto>? AgentReps { get; set; }


        public CreateShippingAgentOrgDto(
            TaxNumber taxNumber,
            Name name,
            Address address,
            List<VesselDto>? vessels = null,
            List<ShippingAgentRepDto>? agentReps = null)
        {
            if (taxNumber == null) 
                throw new ArgumentNullException(nameof(taxNumber));      
            TaxNumber = taxNumber;
            Name = name;
            Address = address;
            Vessels = vessels;
            AgentReps = agentReps;
        }
    }
    
}