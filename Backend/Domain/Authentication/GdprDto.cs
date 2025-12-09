namespace APBA_PortManagementAPI.Backend.Domain.Users.Dtos
{
    /// <summary>
    /// Represents a specific action to be applied to a single personal data field.
    /// Allows the user to either provide a new value for update or request the deletion of the existing value.
    /// </summary>
    public class GdprFieldRequest
    {
        /// <summary>
        /// Gets or sets the new value to replace the existing data.
        /// </summary>
        /// <value>
        /// The new string value. This is used only if <see cref="RequestDeletion"/> is <c>false</c>.
        /// </value>
        public string? NewValue { get; set; }

        /// <summary>
        /// Gets or sets a value indicating whether the data associated with this field should be removed.
        /// </summary>
        /// <value>
        /// <c>true</c> if the user requests the deletion (erasure) of this specific field; otherwise, <c>false</c>.
        /// Default is <c>false</c>.
        /// </value>
        public bool RequestDeletion { get; set; } = false;
    }

    /// <summary>
    /// Represents the Data Transfer Object (DTO) for processing GDPR rectification and erasure requests.
    /// </summary>
    /// <remarks>
    /// This object contains the user identifier and a set of optional field requests. 
    /// Unlike a standard update DTO, each property here is an object (<see cref="GdprFieldRequest"/>) 
    /// that allows the user to explicitly specify whether they want to modify or delete that specific piece of data.
    /// </remarks>
    public class GdprDto
    {
        /// <summary>
        /// Gets or sets the unique identifier (GUID) of the user making the request.
        /// </summary>
        /// <value>
        /// The user's database ID. This is required to locate the correct user record.
        /// </value>
        public Guid UserId { get; set; }

        /// <summary>
        /// Gets or sets the request action for the user's Official Name.
        /// </summary>
        public GdprFieldRequest? OfficialName { get; set; }

        /// <summary>
        /// Gets or sets the request action for the user's Phone Number.
        /// </summary>
        public GdprFieldRequest? Phone { get; set; }

        /// <summary>
        /// Gets or sets the request action for the user's Contact Email.
        /// </summary>
        public GdprFieldRequest? Email { get; set; }

        /// <summary>
        /// Gets or sets the request action for the user's Citizen Card ID.
        /// </summary>
        public GdprFieldRequest? CitizenId { get; set; }

        /// <summary>
        /// Gets or sets the request action for the user's Nationality.
        /// </summary>
        public GdprFieldRequest? Nationality { get; set; }
    }
    
    /// <summary>
    /// DTO used to submit a request for account deletion (Right to be Forgotten).
    /// </summary>
    public class GdprDeletionDto
    {
        /// <summary>
        /// The unique identifier of the user requesting deletion.
        /// Must match the authenticated user's token ID.
        /// </summary>
        public Guid UserId { get; set; }
    }
}