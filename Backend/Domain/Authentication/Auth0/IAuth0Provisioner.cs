namespace APBA_PortManagementAPI.Backend.Domain.Authentication.Auth0
{
    /// <summary>
    /// Defines a minimal abstraction for provisioning users in Auth0.
    /// </summary>
    /// <remarks>
    /// This interface is intentionally limited to a single responsibility:
    /// creating a new Auth0 user account during the application's own user
    /// registration workflow.
    /// <br/><br/>
    /// Implementations **do not** manage roles, permissions, or tokens.
    /// The application remains the source of truth for user records and
    /// authorization; Auth0 is used only as the external identity store.
    /// </remarks>
    public interface IAuth0Provisioner
    {
        /// <summary>
        /// Attempts to create a new user in Auth0 using the configured
        /// database connection (e.g. <c>"Username-Password-Authentication"</c>).
        /// </summary>
        Task<(bool ok, string? error)> SignupUserAsync(string email, string? username, string password);
    }
}