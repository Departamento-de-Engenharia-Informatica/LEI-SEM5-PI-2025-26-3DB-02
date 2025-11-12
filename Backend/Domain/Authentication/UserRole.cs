using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.Authentication
{
    /// <summary>
    /// Association between a user identity and an internal role.
    /// </summary>
    public class UserRole
    {
        /// <summary>Primary key.</summary>
        public Guid Id { get; set; }

        /// <summary>Display or login username (DEV flow / optional in OIDC).</summary>
        public string Username { get; set; } = null!;

        /// <summary>User email (value object) used as the stable identity key.</summary>
        public Email Email { get; set; } = null!;

        /// <summary>List of role names (the <see cref="Role"/> enum values).</summary>
        public List<Role> Roles { get; set; } = new();

        /// <summary>Whether this role assignment is active.</summary>
        public bool IsActive { get; set; } = true;

        /// <summary>When the assignment was activated.</summary>
        public DateTimeOffset? ActivatedAtUtc { get; set; }

        /// <summary>When the assignment was deactivated.</summary>
        public DateTimeOffset? DeactivatedAtUtc { get; set; }

        /// <summary>Optional reason for deactivation.</summary>
        public string? DeactivationReason { get; set; }

        /// <summary>
        /// Required by EF Core. Do not use directly.
        /// </summary>
        protected UserRole()
        {
        }

        /// <summary>
        /// Creates a new <see cref="UserRole"/> instance with explicit state values.
        /// </summary>
        /// <param name="id">Unique identifier of the user.</param>
        /// <param name="email">User email value object. Must be unique in the system.</param>
        /// <param name="username">Optional username used for login or display.</param>
        /// <param name="roles">Collection of roles assigned to the user (must not be null).</param>
        /// <param name="isActive">Indicates whether the user is currently active.</param>
        /// <param name="deactivationReason">If inactive, a textual justification for deactivation.</param>
        /// <param name="activatedAtUtc">
        /// Timestamp of activation. If <paramref name="isActive"/> is true and this value
        /// is <c>null</c>, the constructor assigns <see cref="DateTimeOffset.UtcNow"/>.
        /// </param>
        /// <param name="deactivatedAtUtc">
        /// Timestamp of deactivation. If <paramref name="isActive"/> is false and this value
        /// is <c>null</c>, the constructor assigns <see cref="DateTimeOffset.UtcNow"/>.
        /// </param>
        public UserRole(
            Guid id,
            Email? email,
            string? username,
            List<Role> roles,
            bool isActive,
            string? deactivationReason,
            DateTimeOffset? activatedAtUtc = null,
            DateTimeOffset? deactivatedAtUtc = null)
        {
            Id = id;
            Email = email;
            Username = username;
            IsActive = isActive;
            DeactivationReason = deactivationReason;
            Roles = roles ?? throw new ArgumentNullException(nameof(roles));

            if (isActive)
            {
                ActivatedAtUtc = activatedAtUtc ?? DateTimeOffset.UtcNow;
                DeactivatedAtUtc = null;
            }
            else
            {
                ActivatedAtUtc = null;
                DeactivatedAtUtc = deactivatedAtUtc ?? DateTimeOffset.UtcNow;
            }
        }
    }
}