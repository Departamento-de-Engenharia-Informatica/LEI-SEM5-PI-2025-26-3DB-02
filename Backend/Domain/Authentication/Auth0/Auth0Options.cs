using APBA_PortManagementAPI.Backend.Domain.Authentication.Auth0;

namespace APBA_PortManagementAPI.Backend.Domain.Authentication.Auth0
{
    /// <summary>
    /// Represents the configuration values required to interact with Auth0
    /// from the backend services of this application.
    /// </summary>
    /// <remarks>
    /// These settings are normally bound from <c>appsettings.json</c> (e.g. <c>"Auth0": { ... }</c>)
    /// and injected via <see cref="Microsoft.Extensions.Options.IOptions{TOptions}"/>.
    /// <br/>
    /// The values here are used for either:
    /// <list type="bullet">
    /// <item><description>Signing up users using <c>/dbconnections/signup</c> (no Management API required).</description></item>
    /// <item><description>Calling the Auth0 Management API, if a Machine-to-Machine Client is configured.</description></item>
    /// </list>
    /// </remarks>
    public sealed class Auth0Options
    {
        /// <summary>
        /// The base URL of the Auth0 tenant, including the scheme.
        /// <br/>Example: <c>https://dev-abc123.us.auth0.com</c>
        /// </summary>
        public string Authority { get; set; } = default!;

        /// <summary>
        /// The Client ID of the Auth0 Application being used.
        /// <br/>For signup/login flows, this is typically the **SPA** or **Regular Web App** client.
        /// <br/>For Management API calls, this is the **Machine-to-Machine** client.
        /// </summary>
        public string ClientId { get; set; } = default!;

        /// <summary>
        /// The Client Secret of the Auth0 application.
        /// <br/>Not required for SPA flows, but required for Management API and <c>client_credentials</c> grants.
        /// </summary>
        public string ClientSecret { get; set; } = default!;

        /// <summary>
        /// The name of the Auth0 Database Connection where users are stored.
        /// <br/>Default: <c>"Username-Password-Authentication"</c>
        /// </summary>
        public string Connection { get; set; } = "Username-Password-Authentication";
    }
}
