using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Qualifications
{
    /// <summary>
    /// Represents a qualification that can be assigned to staff members or resources.
    /// - Each qualification has a unique ID and a descriptive name.
    /// - Does not support activation/deactivation as per US 2.2.13.
    /// - Must exist before being associated with staff members or resources.
    /// </summary>
    public sealed class Qualification : AggregateRoot<StringId<Qualification>>
    {
        /// <summary>
        /// Human-readable description of the qualification (e.g., "STS Crane Operator").
        /// </summary>
        public string Description { get; private set; } =  string.Empty;
        
        /// <summary>
        /// Protected constructor for ORM / EF Core.
        /// </summary>
        protected Qualification() {}

        /// <summary>
        /// Creates a new qualification with a given ID and description.
        /// </summary>
        /// <param name="id">Strongly-typed unique identifier for the qualification.</param>
        /// <param name="description">Descriptive name of the qualification.</param>
        /// <exception cref="ArgumentNullException">If id is null.</exception>
        /// <exception cref="ArgumentException">If description is null, empty, or whitespace.</exception>
        public Qualification(StringId<Qualification> id, string description)
        {
            Id = id ??  throw new ArgumentNullException(nameof(id));
            
            if (string.IsNullOrWhiteSpace(description))
                throw new ArgumentException("Description is required.", nameof(description));
            
            Description = description.Trim();
        }
        
        /// <summary>
        /// Factory method for creating a qualification with a string ID.
        /// </summary>
        /// <param name="id">String representation of the ID.</param>
        /// <param name="description">Description of the qualification.</param>
        /// <returns>A new Qualification instance.</returns>
        public static Qualification Create(string id, string description)
            => new(new  StringId<Qualification>(id), description);
        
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