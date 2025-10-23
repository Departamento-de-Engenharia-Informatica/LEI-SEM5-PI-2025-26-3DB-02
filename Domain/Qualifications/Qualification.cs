using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Qualifications
{
    /// <summary>
    /// Represents a qualification that can be assigned to operational staff or resources.
    /// Aggregate Root identified by a strongly-typed string ID.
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

        /// <summary>EF Core needs a parameterless constructor.</summary>
        private Qualification() { }

        /// <summary>Factory method creating a qualification with a string ID.</summary>
        public static Qualification Create(string id, string description)
            => new(new StringId<Qualification>(id), description);

        /// <summary>Updates the qualification description.</summary>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));
            Description = newDescription.Trim();
        }

        public override string ToString() => $"{Id.AsString()} - {Description}";
    }
}