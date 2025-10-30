namespace APBA_PortManagementAPI.Backend.Domain.Qualifications
{
    /// <summary>
    /// Data Transfer Object for a Qualification entity.
    /// Carries ID and Description for read/display operations.
    /// </summary>
    public class QualificationDto
    {
        /// <summary>
        /// Unique identifier for the qualification.
        /// </summary>
        public string Id { get; set; }
        
        /// <summary>
        /// Human-readable description of the qualification.
        /// Example: "STS Crane Operator".
        /// </summary>
        public string Description { get; set; }
        
        public QualificationDto() { }
        
        /// <summary>
        /// Constructs a new DTO instance.
        /// </summary>
        public QualificationDto(string id, string description)
        { 
            Id = id;
            Description = description;
        }
    }
}