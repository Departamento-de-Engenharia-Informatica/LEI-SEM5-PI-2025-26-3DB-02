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
        
        
        
        public List<Vessel> Vessels = new();

        public List<ShippingAgentRep> AgentReps = new();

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

      
   

        /// <summary>Adds a vessel if it doesn't already exist.</summary>
        public void AddVessel(Vessel vessel)
        {
            ArgumentNullException.ThrowIfNull(vessel);
            if (Vessels.Any(v => v.Id == vessel.Id)) return;
            Vessels.Add(vessel);
        }

        
        public void AddRepresentative(ShippingAgentRep rep)
        {
            ArgumentNullException.ThrowIfNull(rep);
            if (AgentReps.Any(r => r.Id == rep.Id))
                throw new InvalidOperationException("Representative already exists.");

            AgentReps.Add(rep);
        }
        
        public void RemoveRepresentative(ShippingAgentRep rep)
        {
            ArgumentNullException.ThrowIfNull(rep);
            AgentReps.Remove(rep);
        }

        /// <summary>Replaces all vessels with a new list.</summary>
        public void ReplaceVessels(List<Vessel> newVessels)
        {
            ArgumentNullException.ThrowIfNull(newVessels);
            Vessels.Clear();
            Vessels.AddRange(newVessels.DistinctBy(v => v.Id));
        }

        /// <summary>Replaces all representatives with a new list.</summary>
        public void ReplaceRepresentatives(List<ShippingAgentRep> newReps)
        {
            ArgumentNullException.ThrowIfNull(newReps);
            AgentReps.Clear();
            AgentReps.AddRange(newReps.DistinctBy(r => r.Id));
        }

    }
}