namespace APBA_PortManagementAPI.Backend.Domain.Users.Dtos
{
    /// <summary>
    /// Represents the data transfer object (DTO) used to submit a GDPR "Right to Rectification" request.
    /// </summary>
    /// <remarks>
    /// This object contains the user's identifier and a set of optional fields.
    /// Only the fields that require correction should be populated; others can remain null.
    /// </remarks>
    public class GdprRectificationDto
    {
        /// <summary>
        /// Gets or sets the unique identifier (GUID) of the user making the request.
        /// </summary>
        /// <value>
        /// A <see cref="Guid"/> representing the user's primary key in the database.
        /// This field is mandatory to ensure the correct user record is targeted.
        /// </value>
        public Guid UserId { get; set; } 

        /// <summary>
        /// Gets or sets the new official name.
        /// </summary>
        /// <value>
        /// The corrected name string, or <c>null</c> if no change is requested.
        /// </value>
        public string? NewName { get; set; }

        /// <summary>
        /// Gets or sets the new phone number.
        /// </summary>
        /// <value>
        /// The corrected phone number string, or <c>null</c> if no change is requested.
        /// </value>
        public string? NewPhone { get; set; }

        /// <summary>
        /// Gets or sets the new contact email address.
        /// </summary>
        /// <value>
        /// The corrected email string, or <c>null</c> if no change is requested.
        /// </value>
        public string? NewEmail { get; set; }

        /// <summary>
        /// Gets or sets the new Citizen Card ID (or equivalent identification document).
        /// </summary>
        /// <value>
        /// The corrected identification number, or <c>null</c> if no change is requested.
        /// </value>
        public string? NewCitizenId { get; set; }

        /// <summary>
        /// Gets or sets the new nationality.
        /// </summary>
        /// <value>
        /// The corrected nationality string, or <c>null</c> if no change is requested.
        /// </value>
        public string? NewNationality { get; set; }
    }
}