namespace APBA_PortManagementAPI.Domain.Qualifications
{
    /// <summary>
    /// Data Transfer Object for a Qualification entity.
    /// Carries ID and Description for read/display operations.
    /// </summary>
    public class QualificationDto
    {
        /// <summary>
        /// Globally unique identifier for the qualification.
        /// Used to uniquely identify the qualification across systems and layers.
        /// </summary>
        public Guid Id { get; set; }
        
        /// <summary>
        /// Human-readable description of the qualification.
        /// Example: "STS Crane Operator".
        /// </summary>
        public string Description { get; set; }
        
        /// <summary>
        /// Constructs a new DTO instance.
        /// </summary>
        public QualificationDto(Guid id, string description)
        { 
            Id = id;
            Description = description;
        }
    }
}