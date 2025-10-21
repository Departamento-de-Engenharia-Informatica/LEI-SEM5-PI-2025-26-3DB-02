using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot
{
    
    public sealed class ShippingAgentOrg : IAggregateRoot<TaxNumber>
    {
        public TaxNumber Id { get; }
        
        public Name Name { get; private set; }
        
        public Address Address { get; private set; }
        
        public ShippingAgentOrg (){}
        
        public ShippingAgentOrg(TaxNumber id, Name name, Address address)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Address = address ?? throw new ArgumentNullException(nameof(address));
            
        }
        
        public void UpdateName(Name newName)
        {
            Name = newName ?? throw new ArgumentNullException(nameof(newName));
        }

        public void UpdateAddress(Address newAddress)
        {
            Address = newAddress ?? throw new ArgumentNullException(nameof(newAddress));
        }
    }
}