using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Represents an individual crew member associated with a vessel visit.
    /// - This is an **entity** inside the VesselVisit aggregate.
    /// - Its **identity** is the CitizenId (tax/personal identifier).
    /// - It is uniquely identified within the system by that CitizenId.
    /// </summary>
    public sealed class CrewMember : Entity<CitizenId>
    {
        /// <summary>
        /// Citizen ID — acts as the unique identity of this CrewMember.
        /// </summary>
        public CitizenId CitizenId => Id;

        /// <summary>
        /// Full name of the crew member.
        /// </summary>
        public Name Name { get; private set; } = null!;

        /// <summary>
        /// Nationality (ISO text, e.g. "PT", "ES", "BR").
        /// </summary>
        public string Nationality { get; private set; } = string.Empty;

        /// <summary>
        /// Protected constructor required for EF Core / ORM materialization.
        /// </summary>
        protected CrewMember() { }

        /// <summary>
        /// Creates a new crew member entity with validation.
        /// </summary>
        /// <param name="citizenId">Unique citizen ID (identity of the crew member).</param>
        /// <param name="name">Full name of the crew member.</param>
        /// <param name="nationality">Nationality in text or ISO code.</param>
        public CrewMember(CitizenId citizenId, Name name, string nationality)
            : base(citizenId)
        {
            Name = name ?? throw new ArgumentNullException(nameof(name));

            if (string.IsNullOrWhiteSpace(nationality))
                throw new ArgumentException("Nationality is required.", nameof(nationality));

            Nationality = nationality.Trim();
        }

        /// <summary>
        /// Returns a readable string representation for a crew member.
        /// </summary>
        public override string ToString()
            => $"{Name} ({Nationality}) - Citizen ID: {CitizenId}";
    }
}
