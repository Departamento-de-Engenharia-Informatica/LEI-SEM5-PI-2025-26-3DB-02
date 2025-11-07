namespace APBA_PortManagementAPI.Backend.Domain.Authentication.Dtos
{
    /// <summary>
    /// Data Transfer Object used to create a new application user and assign roles.
    /// </summary>
    /// <remarks>
    /// This DTO is consumed by the API when a new user is registered.
    /// Auth0 signup is triggered separately; roles are stored in the application's domain.
    /// </remarks>
    public sealed class CreateUserDto
    {
        /// <summary>
        /// The user’s unique email address. Required for login and external authentication.
        /// </summary>
        public string? Email { get; set; }

        /// <summary>
        /// Optional username for display or login purposes. Can be null or empty.
        /// </summary>
        public string? Username { get; set; }

        /// <summary>
        /// List of application-level role names to assign to the new user.
        /// </summary>
        public List<string>? Roles { get; set; }

        /// <summary>
        /// Optional reason for initial deactivation. If null, user is created as active.
        /// </summary>
        public string? DeactivationReason { get; set; }
    }

    /// <summary>
    /// DTO used to completely replace the set of roles assigned to a user.
    /// </summary>
    public sealed class ReplaceRolesDto
    {
        /// <summary>
        /// New list of roles. If null or empty, the user will end up with no roles.
        /// </summary>
        public List<string>? Roles { get; set; }
    }

    /// <summary>
    /// DTO representing a single role assignment or removal.
    /// </summary>
    public sealed class SingleRoleDto
    {
        /// <summary>
        /// The role name to add or remove.
        /// </summary>
        public string Role { get; set; } = default!;
    }

    /// <summary>
    /// DTO used when deactivating a user, allowing an optional human-readable reason.
    /// </summary>
    public sealed class ActivateDto
    {
        /// <summary>
        /// Textual reason for activation or deactivation. Optional.
        /// </summary>
        public string? Reason { get; set; }
    }

    /// <summary>
    /// DTO returned when querying user lists or fetching a single user.
    /// Contains summary information only, suitable for UI display.
    /// </summary>
    public sealed class UserSummaryDto
    {
        /// <summary>
        /// Unique identifier of the user.
        /// </summary>
        public Guid Id { get; set; }

        /// <summary>
        /// The user's email address.
        /// </summary>
        public string? Email { get; set; }

        /// <summary>
        /// Optional username associated with the account.
        /// </summary>
        public string? Username { get; set; }

        /// <summary>
        /// Whether the user is currently active.
        /// </summary>
        public bool IsActive { get; set; }

        /// <summary>
        /// Reason provided when the user was deactivated. Null if user is active.
        /// </summary>
        public string? DeactivationReason { get; set; }

        /// <summary>
        /// Date and time (UTC) when the user was activated, if known.
        /// </summary>
        public DateTimeOffset? ActivatedAtUtc { get; set; }

        /// <summary>
        /// Date and time (UTC) when the user was deactivated, if known.
        /// </summary>
        public DateTimeOffset? DeactivatedAtUtc { get; set; }

        /// <summary>
        /// List of application-level roles currently assigned to the user.
        /// </summary>
        public List<string> Roles { get; set; } = new();
    }
}
