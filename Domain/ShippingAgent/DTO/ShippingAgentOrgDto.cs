using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO

{
    public class ShippingAgentOrgDto
    {
        public TaxNumber TaxNumber { get; set; }
        public Address Address { get; set; }
        public Name Name { get; set; }
        
        public List<VesselDto> OwnedVessels { get; set; }
        public List<ShippingAgentRepDto> AgentReps { get; set; }


        public ShippingAgentOrgDto(
            TaxNumber taxNumber,
            Address address,
            Name name,
            List<VesselDto> ownedVessels,
            List<ShippingAgentRepDto> agentReps)
        {
            TaxNumber = taxNumber;
            Address = address;
            Name = name;
            OwnedVessels = ownedVessels ?? new List<VesselDto>();
            AgentReps = agentReps ?? new List<ShippingAgentRepDto>();

        }
    }
}