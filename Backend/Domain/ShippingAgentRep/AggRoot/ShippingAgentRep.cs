using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.AggRoot
{
    public sealed class ShippingAgentRep : IAggregateRoot<CitizenId>
    {
        public CitizenId Id { get; private set; }
        public Name Name { get; private set; }
        public string Nationality { get; private set; }
        public ScalingRequest ScalingRequest { get;  set; }
        public TaxNumber OrgTaxNumber { get; private set; }
        
        public string FirstName => Name.FirstName;
        public string LastName => Name.LastName;

        private ShippingAgentRep() { } // EF Core only

        public ShippingAgentRep(
            CitizenId id,
            Name name,
            string nationality,
            ScalingRequest scalingRequest,
            TaxNumber org)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Name = name ?? throw new ArgumentNullException(nameof(name));

            if (string.IsNullOrWhiteSpace(nationality))
                throw new ArgumentException("Nationality is required.", nameof(nationality));

            Nationality = nationality.Trim();
            ScalingRequest = scalingRequest ?? throw new ArgumentNullException(nameof(scalingRequest));
            OrgTaxNumber = org ?? throw new ArgumentNullException(nameof(org));
        }

        // ----------------------------------------------------------------------
        // 🧩 Domain update methods (used by service layer)
        // ----------------------------------------------------------------------

        /// <summary>
        /// Updates the representative's name.
        /// </summary>
        public void UpdateName(Name newName)
        {
            if (newName == null) throw new ArgumentNullException(nameof(newName));
            if (string.IsNullOrWhiteSpace(newName.FirstName))
                throw new ArgumentException("MainName is required.", nameof(newName));
            if (string.IsNullOrWhiteSpace(newName.LastName))
                throw new ArgumentException("AlternativeName is required.", nameof(newName));

            Name = newName;
        }

        /// <summary>
        /// Updates the nationality of the representative.
        /// </summary>
        public void UpdateNationality(string nationality)
        {
            if (string.IsNullOrWhiteSpace(nationality))
                throw new ArgumentException("Nationality cannot be empty.", nameof(nationality));

            Nationality = nationality.Trim();
        }

        /// <summary>
        /// Updates the organization (by Tax Number).
        /// </summary>
        public void UpdateOrganization(TaxNumber newOrgTaxNumber)
        {
            OrgTaxNumber = newOrgTaxNumber ?? throw new ArgumentNullException(nameof(newOrgTaxNumber));
        }

        /// <summary>
        /// Updates the scaling request assigned to this representative.
        /// </summary>
        public void UpdateScalingRequest(ScalingRequest scalingRequest)
        {
            ScalingRequest = scalingRequest ?? throw new ArgumentNullException(nameof(scalingRequest));
        }

        public override string ToString()
            => $"{Name} ({Nationality}) - Citizen ID: {Id}";
    }
}
