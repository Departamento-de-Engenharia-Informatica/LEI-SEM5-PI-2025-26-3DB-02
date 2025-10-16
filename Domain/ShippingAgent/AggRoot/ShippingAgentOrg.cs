using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ShippingAgent;

namespace APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot
{


    public sealed class ShippingAgentOrg : IAggregateRoot<TaxNumber>
    {
        public TaxNumber Id { get; private set; }
        
        public Name Name { get; private set; }
        
        public Address Address { get; private set; }
        
        public Vessel Vessel { get; private set; }
        
        private readonly List<Vessel> _vessels = new();
        
        public IReadOnlyCollection<Vessel> Vessels => _vessels.AsReadOnly();


        private readonly List<ShippingAgentRep> _agentReps = new();
        public IReadOnlyCollection<ShippingAgentRep> ShippingAgentReps => _agentReps.AsReadOnly();

        public ShippingAgentOrg (){}
        public ShippingAgentOrg(TaxNumber id, Name name, Address address)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Address = address ?? throw new ArgumentNullException(nameof(address));
        }
        
        
        
        public void UpdateInfo(Name name, Address address, Email email)
        {
            Name = name ?? throw new ArgumentNullException(nameof(name));
            Address = address ?? throw new ArgumentNullException(nameof(address));
        }


        public void addVessel(Vessel vessel)
        {
            ArgumentNullException.ThrowIfNull(vessel);
            _vessels.Add(vessel);
        }

        public void removeVessel(Vessel vessel)
        {
            ArgumentNullException.ThrowIfNull(vessel);
            _vessels.Remove(vessel);
        }
        
        public void AddRepresentative(ShippingAgentRep rep)
        {
            ArgumentNullException.ThrowIfNull(rep);
            if (_agentReps.Any(r => r.Id == rep.Id))
                throw new InvalidOperationException("Representative already exists.");

            _agentReps.Add(rep);
        }
        
        public void RemoveRepresentative(ShippingAgentRep rep)
        {
            ArgumentNullException.ThrowIfNull(rep);
            _agentReps.Remove(rep);
        }



    }
}