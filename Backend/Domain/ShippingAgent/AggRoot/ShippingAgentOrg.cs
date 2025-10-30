using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot
{
    public sealed class ShippingAgentOrg : IAggregateRoot<TaxNumber>
    {
        public TaxNumber Id { get; }

        public Name Name { get; private set; }

        // Apenas na org: exposer MainName e AlternativeName
        public string MainName => Name.FirstName;
        public string AlternativeName => Name.LastName;

        public Address Address { get; private set; }

        public ShippingAgentOrg() { } // EF Core

        // Construtor existente, continua recebendo Name
        public ShippingAgentOrg(TaxNumber id, Name name, Address address)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Address = address ?? throw new ArgumentNullException(nameof(address));
        }

        // Atualiza Name da org (garantindo que MainName/AlternativeName sejam válidos)
        public void UpdateName(Name newName)
        {
            if (newName == null) throw new ArgumentNullException(nameof(newName));
            if (string.IsNullOrWhiteSpace(newName.FirstName))
                throw new ArgumentException("MainName is required.", nameof(newName));
            if (string.IsNullOrWhiteSpace(newName.LastName))
                throw new ArgumentException("AlternativeName is required.", nameof(newName));

            Name = newName;
        }

        public void UpdateAddress(Address newAddress)
        {
            Address = newAddress ?? throw new ArgumentNullException(nameof(newAddress));
        }
    }
}