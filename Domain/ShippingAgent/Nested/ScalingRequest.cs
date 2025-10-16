using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ShippingAgent;

public class ScalingRequest 
{
    public StringId<ScalingRequest> Id { get; init; }
    
    public String Description { get; init; }
    
    public Status Status { get; init; }
    
    
    private ScalingRequest() { }
    
    private ScalingRequest(StringId<ScalingRequest> id, String description,  Status status)
    {
        Id = id;
        Description = description ?? throw new ArgumentNullException(nameof(description));
        Status = status;
    }
    
    
    
}
