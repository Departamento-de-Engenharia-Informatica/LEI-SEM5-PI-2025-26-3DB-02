using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.DTO
{
    public class CreateShippingAgentOrgDto
    {
        public string TaxNumber { get;}
        public Name Name { get;  }
        public Address Address { get;  }

        public CreateShippingAgentOrgDto(
            string taxNumber,
            Name name,
            Address address
           )
        {
            ArgumentNullException.ThrowIfNull(taxNumber);
            TaxNumber = taxNumber;
            Name = name;
            Address = address;
           
        }
    }
}