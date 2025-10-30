using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgent.DTO
{
    public class CreateShippingAgentOrgDto
    {
        public string TaxNumber { get;}
        public string MainName { get; }
        public string AlternativeName { get; }
        public Address Address { get;  }

        public CreateShippingAgentOrgDto(
            string taxNumber,
            string mainName,
            string alternativeName,
            Address address
           )
        {
            ArgumentNullException.ThrowIfNull(taxNumber);
            ArgumentNullException.ThrowIfNull(mainName);

            TaxNumber = taxNumber;
            MainName = mainName;
            AlternativeName = alternativeName;
            Address = address;
           
        }
    }
}