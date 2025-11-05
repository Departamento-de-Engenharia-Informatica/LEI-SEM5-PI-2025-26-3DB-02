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
    }
}