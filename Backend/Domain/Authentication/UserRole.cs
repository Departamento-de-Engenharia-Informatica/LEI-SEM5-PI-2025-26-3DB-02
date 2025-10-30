using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.Authentication
{
    /// <summary>
    /// Represents the association between a user and their assigned role(s) within the system.
    /// </summary>
    public class UserRole
    {
        /// <summary>
        /// Unique identifier for the user-role record.
        /// </summary>
        public Guid Id { get; set; }

        /// <summary>
        /// The username associated with this user (maybe used for display or authentication).
        /// </summary>
        public string Username { get; set; } = null!;
        
        /// <summary>
        /// The user's email address (value object).
        /// </summary>
        public Email Email { get; set; } = null!;

        /// <summary>
        /// The name of the role assigned to the user.
        /// Must correspond to a value from the <see cref="Role"/> enum.
        /// </summary>
        public string RoleName { get; set; } = null!;
    }
}