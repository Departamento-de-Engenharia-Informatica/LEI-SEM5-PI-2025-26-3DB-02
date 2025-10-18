using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO;

public class CreateShippingAgentOrgWithRepDto
{
    public CreateShippingAgentOrgDto Org { get; set; } = null!;
    public CreateShippingAgentRepDto Rep { get; set; } = null!;
}