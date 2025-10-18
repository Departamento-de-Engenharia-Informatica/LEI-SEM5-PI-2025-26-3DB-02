using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO
{
    public class ScalingRequestDto
    {
        public StringId<ScalingRequest> Id { get; set; }
        
        public String Description { get; set; }
    
        public Status Status { get; set; }

        public ScalingRequestDto(
            StringId<ScalingRequest> id,
            String description,
            Status status)
        {
            Id = id;
            Description = description;
            Status = status;
        }
        
    }
}