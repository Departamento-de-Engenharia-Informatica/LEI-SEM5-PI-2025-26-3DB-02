using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.DTO;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgent.DTO;

public class CreateShippingAgentOrgWithRepDto
{
    public CreateShippingAgentOrgDto Org { get; }
    public CreateShippingAgentRepDto Rep { get; }

    public CreateShippingAgentOrgWithRepDto(CreateShippingAgentOrgDto org, CreateShippingAgentRepDto rep)
    {
        Org = org;
        Rep = rep;
    }
}
