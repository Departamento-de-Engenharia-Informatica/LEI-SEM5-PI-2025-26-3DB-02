using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.Qualifications
{
    /// <summary>
    /// Aggregate root representing a professional qualification that can be assigned to operational staff or resources.
    /// Identified by a strongly-typed <see cref="StringId{Qualification}"/>.
    /// </summary>
    public sealed class Qualification : IAggregateRoot<StringId<Qualification>>
    {
        /// <summary>Aggregate identifier.</summary>
        public StringId<Qualification> Id { get; private set; }

        /// <summary>Human-readable description (e.g., "STS Crane Operator").</summary>
        public string Description { get; private set; }

        private Qualification(StringId<Qualification> id, string description)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));
            Description = description.Trim();
        }

        /// <summary>Parameterless constructor required by EF Core.</summary>
        private Qualification() { }

        /// <summary>
        /// Factory method that creates a <see cref="Qualification"/> from a string identifier.
        /// </summary>
        /// <param name="id">Qualification code (stored as <see cref="StringId{Qualification}"/>).</param>
        /// <param name="description">Human-readable description.</param>
        public static Qualification Create(string id, string description)
            => new(new StringId<Qualification>(id), description);

        /// <summary>
        /// Updates the qualification description.
        /// </summary>
        /// <param name="newDescription">New human-readable description.</param>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));
            Description = newDescription.Trim();
        }

        /// <summary>Readable representation combining code and description.</summary>
        public override string ToString() => $"{Id.AsString()} - {Description}";
    }
}
