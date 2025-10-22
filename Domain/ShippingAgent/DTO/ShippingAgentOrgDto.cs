using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO

{
    public class ShippingAgentOrgDto
    {
        public TaxNumber TaxNumber { get; set; }
        public Address Address { get; set; }
        public Name Name { get; set; }
        
        public ShippingAgentOrgDto(
            TaxNumber taxNumber,
            Address address,
            Name name)
        {
            TaxNumber = taxNumber;
            Address = address;
            Name = name;
        }
    }
}