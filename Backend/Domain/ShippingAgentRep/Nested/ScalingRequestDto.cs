using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Backend.Domain.Enums;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested
{
    public class ScalingRequestDto
    {
        public string Id { get; set; }
        
        public string Description { get; set; }
    
        public Status Status { get; set; }
        
[JsonConstructor]
        public ScalingRequestDto(
            string id,
            string description,
            Status status)
        {
            Id = id;
            Description = description;
            Status = status;
        }
        
    }
}