using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgent.DTO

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