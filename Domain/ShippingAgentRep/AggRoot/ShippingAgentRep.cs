using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent
{
    public sealed class ShippingAgentRep : IAggregateRoot<CitizenId>
    {
        
        public CitizenId Id { get; private set; }
        public Name Name { get; private set; }
        public String Nationality { get; private set; }
        
        public ScalingRequest ScalingRequest { get;  set; }
        
        public TaxNumber OrgTaxNumber { get; private set; }
        
        public ShippingAgentRep (){}
        public ShippingAgentRep (CitizenId id, Name name, string nationality, ScalingRequest scalingRequest, TaxNumber org)
            
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            if (string.IsNullOrWhiteSpace(nationality))
                throw new ArgumentException("Nationality is required.", nameof(nationality));
            Nationality = nationality.Trim();
            ScalingRequest = scalingRequest ?? throw new ArgumentNullException(nameof(scalingRequest));
            OrgTaxNumber = org ?? throw new ArgumentNullException(nameof(org));
        }
        
        public override string ToString()
            => $"{Name} ({Nationality}) - Citizen ID: {Id}";
    }

    }
