using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Qualifications
{
    /// <summary>
    /// Represents a qualification that can be assigned to staff members or resources.
    /// - Aggregate Root identified by a strongly-typed string ID.
    /// - Each qualification has a descriptive name.
    /// - Must exist before being associated with staff members or resources.
    /// </summary>
    public sealed class Qualification : IAggregateRoot<StringId<Qualification>>
    {
        /// <summary>Aggregate identifier.</summary>
        public StringId<Qualification> Id { get; private set; }

        /// <summary>Human-readable description of the qualification (e.g., "STS Crane Operator").</summary>
        public string Description { get; private set; }
        
        /// <summary>
        /// Creates a new qualification with a given ID and description.
        /// </summary>
        private Qualification(StringId<Qualification> id, string description)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));

            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));

            Description = description.Trim();
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="Qualification"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private Qualification() { } // For ORM
        
        /// <summary>
        /// Factory method for creating a qualification with a string ID.
        /// </summary>
        public static Qualification Create(string id, string description)
            => new(new StringId<Qualification>(id), description);

        /// <summary>
        /// Updates the qualification description.
        /// </summary>
        public void UpdateDescription(string newDescription)
        {
            if (string.IsNullOrWhiteSpace(newDescription))
                throw new ArgumentException("Description cannot be empty.", nameof(newDescription));

            Description = newDescription.Trim();
        }

        /// <summary>
        /// Returns a string representation for logging/debugging.
        /// </summary>
        public override string ToString()
            => $"{Id.AsString()} - {Description}";
    }
}