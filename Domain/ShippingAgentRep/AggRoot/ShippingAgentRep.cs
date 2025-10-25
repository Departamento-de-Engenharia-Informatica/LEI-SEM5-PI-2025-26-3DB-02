using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.ShippingAgent
{
    public sealed class ShippingAgentRep : IAggregateRoot<CitizenId>
    {
        public CitizenId Id { get; private set; }
        public Name Name { get; private set; }
        public string Nationality { get; private set; }
        public ScalingRequest ScalingRequest { get;  set; }
        public TaxNumber OrgTaxNumber { get; private set; }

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
        public void UpdateName(string firstName, string lastName)
        {
            if (string.IsNullOrWhiteSpace(firstName))
                throw new ArgumentException("First name is required.", nameof(firstName));
            if (string.IsNullOrWhiteSpace(lastName))
                throw new ArgumentException("Last name is required.", nameof(lastName));

            Name = new Name(firstName, lastName);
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
