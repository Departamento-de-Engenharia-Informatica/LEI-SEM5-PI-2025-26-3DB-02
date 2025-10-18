using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Authentication
{
    /// <summary>
    /// Represents a link between a user's email and an assigned role in the system.
    /// </summary>
    public class UserRole
    {
        /// <summary>
        /// The unique identifier of the user.
        /// </summary>
        public Guid Id { get; set; }

        /// <summary>
        /// The unique email of the user - User email (value object).
        /// </summary>
        public Email Email { get; set; } = null!;

        /// <summary>
        /// The name of the role (must match a value in the Role enum).
        /// </summary>
        public string RoleName { get; set; } = null!;
    }
}