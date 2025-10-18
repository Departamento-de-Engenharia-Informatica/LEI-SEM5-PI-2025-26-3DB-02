using System.Net.Mail;
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace APBA_PortManagementAPI.Domain.Authentication
{
    /// <summary>
    /// Development-only authentication handler that authorizes users directly
    /// via the <c>Authorization</c> HTTP header containing an email address.
    /// </summary>
    /// <remarks>
    /// <para>
    /// This handler is designed exclusively for development and testing environments,
    /// allowing developers to impersonate users without going through OAuth or any
    /// external Identity Provider (IdP).
    /// </para>
    /// <para>
    /// Example usage:
    /// <code>
    /// Authorization: user@example.com
    /// </code>
    /// </para>
    /// <para>
    /// Roles are not included here; they are loaded from the database through
    /// <see cref="DbRolesClaimsTransformation"/> after authentication succeeds.
    /// </para>
    /// </remarks>
    public sealed class AuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        /// <summary>
        /// The authentication scheme name used by this handler.
        /// </summary>
        public const string Scheme = "EmailHeader";

        /// <summary>
        /// Initializes a new instance of the <see cref="AuthHandler"/> class.
        /// </summary>
        public AuthHandler(
            IOptionsMonitor<AuthenticationSchemeOptions> options,
            ILoggerFactory logger,
            UrlEncoder encoder,
            ISystemClock clock) : base(options, logger, encoder, clock) { }

        /// <summary>
        /// Authenticates the incoming HTTP request by reading the
        /// <c>Authorization</c> header as an email address.
        /// </summary>
        /// <returns>
        /// A successful <see cref="AuthenticateResult"/> if the email is valid;
        /// otherwise, a failure result or <see cref="AuthenticateResult.NoResult"/> if missing.
        /// </returns>
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var header = Request.Headers.Authorization.ToString();

            if (string.IsNullOrWhiteSpace(header))
                return Task.FromResult(AuthenticateResult.NoResult());

            if (!IsValidEmail(header))
                return Task.FromResult(AuthenticateResult.Fail("Invalid Authorization header. Expected an email address."));

            var claims = new[]
            {
                new Claim(ClaimTypes.Name,  header),
                new Claim(ClaimTypes.Email, header)
            };

            var identity  = new ClaimsIdentity(claims, Scheme);
            var principal = new ClaimsPrincipal(identity);
            var ticket    = new AuthenticationTicket(principal, Scheme);

            return Task.FromResult(AuthenticateResult.Success(ticket));
        }

        /// <summary>
        /// Performs a basic validation of the provided email address.
        /// </summary>
        /// <param name="value">The email address to validate.</param>
        /// <returns><c>true</c> if the email is valid; otherwise, <c>false</c>.</returns>
        private static bool IsValidEmail(string value)
        {
            try
            {
                var _ = new MailAddress(value);
                return true;
            }
            catch
            {
                return false;
            }
        }
    }
}