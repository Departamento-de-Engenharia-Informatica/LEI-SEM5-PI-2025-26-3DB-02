using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO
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