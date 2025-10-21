using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO;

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
