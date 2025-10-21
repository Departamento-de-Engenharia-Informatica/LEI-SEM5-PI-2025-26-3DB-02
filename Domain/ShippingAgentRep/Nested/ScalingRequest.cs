using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ShippingAgent;

public class ScalingRequest 
{
    public StringId<ScalingRequest> Id { get; private set; }
    
    public string Description { get; private set; }
    
    public Status Status { get; private set; }
    
    private ScalingRequest() { }
    
    public ScalingRequest(StringId<ScalingRequest> id, string description,  Status status)
    {
        Id = id;
        Description = description ?? throw new ArgumentNullException(nameof(description));
        Status = status;
    }
    
    
    
}
