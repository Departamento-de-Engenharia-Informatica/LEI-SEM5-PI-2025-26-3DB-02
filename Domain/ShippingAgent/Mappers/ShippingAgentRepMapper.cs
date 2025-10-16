using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.Mappers
{
    public static class ShippingAgentRepMapper
    {
        // Domain -> DTO
        public static ShippingAgentRepDto ToDto(this ShippingAgentRep rep) =>
            new ShippingAgentRepDto(
                citizenId: rep.CitizenId, 
                name: rep.Name,
                nationality: rep.Nationality,
                scalingRequest: rep.ScalingRequest,
                org: rep.Org
            );

        public static List<ShippingAgentRepDto> ToDtoList(this IEnumerable<ShippingAgentRep> reps) =>
            reps.Select(r => r.ToDto()).ToList();

        // Creating DTO -> Domain
        public static ShippingAgentRep FromCreatingDto(this CreateShippingAgentRepDto dto)
        {
            return new ShippingAgentRep(
                id: dto.CitizenId, // Or another ID generation logic if needed
                name: dto.Name,
                nationality: dto.Nationality,
                org: dto.Org
            )
            {
                // optionally assign ScalingRequest if provided
                ScalingRequest = dto.ScalingRequest
            };
        }
    }
}