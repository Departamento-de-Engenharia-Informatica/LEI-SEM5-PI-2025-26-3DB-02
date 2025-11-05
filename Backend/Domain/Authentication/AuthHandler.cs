using System.Net.Mail;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace APBA_PortManagementAPI.Backend.Domain.Authentication
{
    /// <summary>
    /// Development-only authentication handler that treats the <c>Authorization</c> header
    /// as either an email address or a username and authenticates the request accordingly.
    /// </summary>
    /// <remarks>
    /// <para>
    /// This handler is intended for development and testing only, allowing developers to
    /// impersonate a user without an external IdP. Example usages:
    /// </para>
    /// <code>
    /// Authorization: user@example.com
    /// Authorization: PortOfficer
    /// </code>
    /// <para>
    /// Claims produced:
    /// </para>
    /// <list type="bullet">
    ///   <item><description><see cref="ClaimTypes.Name"/> — always set to the raw header value.</description></item>
    ///   <item><description><see cref="ClaimTypes.Email"/> — set only if the value is a valid email.</description></item>
    ///   <item><description><c>"preferred_username"</c> — set only if the value is a valid username.</description></item>
    /// </list>
    /// <para>
    /// Role claims are not issued here. They are appended by
    /// <see cref="DbRolesClaimsTransformation"/> based on database records.
    /// </para>
    /// </remarks>
    public sealed partial class AuthHandler : AuthenticationHandler<AuthenticationSchemeOptions>
    {
        /// <summary>The authentication scheme name for this handler.</summary>
        public new const string Scheme = "EmailOrUsernameHeader";

        /// <summary>
        /// Initializes a new instance of the <see cref="AuthHandler"/> class.
        /// </summary>
        public AuthHandler(
            IOptionsMonitor<AuthenticationSchemeOptions> options,
            ILoggerFactory logger,
            UrlEncoder encoder,
            ISystemClock clock) : base(options, logger, encoder, clock) { }

        /// <summary>
        /// Attempts to authenticate by interpreting the <c>Authorization</c> header
        /// as an email or as a username.
        /// </summary>
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var raw = Request.Headers.Authorization.ToString();

            if (string.IsNullOrWhiteSpace(raw))
                return Task.FromResult(AuthenticateResult.NoResult());

            var isEmail = IsValidEmail(raw);
            var isUsername = !isEmail && IsValidUsername(raw);

            if (!isEmail && !isUsername)
                return Task.FromResult(AuthenticateResult.Fail(
                    "Invalid Authorization header. Provide a valid email or username."));

            var claims = new List<Claim>
            {
                new(ClaimTypes.Name, raw),
                // standard-ish custom claim name for username
                isEmail ? new Claim(ClaimTypes.Email, raw) : new Claim("preferred_username", raw)
            };

            var identity  = new ClaimsIdentity(claims, Scheme);
            var principal = new ClaimsPrincipal(identity);
            var ticket    = new AuthenticationTicket(principal, Scheme);

            return Task.FromResult(AuthenticateResult.Success(ticket));
        }

        /// <summary>
        /// Writes a JSON body for 401 Unauthorized challenges.
        /// </summary>
        protected override async Task HandleChallengeAsync(AuthenticationProperties properties)
        {
            Response.StatusCode = StatusCodes.Status401Unauthorized;
            Response.ContentType = "application/json";
            await Response.WriteAsync("""
            {
              "title":"Unauthorized",
              "status":401,
              "detail":"Authentication is required to access this resource."
            }
            """);
        }

        /// <summary>
        /// Writes a JSON body for 403 Forbidden results.
        /// </summary>
        protected override async Task HandleForbiddenAsync(AuthenticationProperties properties)
        {
            Response.StatusCode  = StatusCodes.Status403Forbidden;
            Response.ContentType = "application/json";
            
            const string key = DbRolesClaimsTransformation.InactiveUserKey;

            if (Context.Items.TryGetValue(key, out var msg) && msg is string reason && !string.IsNullOrWhiteSpace(reason))
            {
                await Response.WriteAsync($$"""
                                            {"title":"Inactive","status":403,"detail":"{{reason}}"}
                                            """);
                return;
            }
            
            await Response.WriteAsync("""
                                      {"title":"Forbidden","status":403,"detail":"You do not have permission to perform this action."}
                                      """);
        }

        /// <summary>
        /// Basic email validation using <see cref="MailAddress"/>.
        /// </summary>
        private static bool IsValidEmail(string value)
        {
            try { _ = new MailAddress(value); return true; }
            catch { return false; }
        }

        /// <summary>
        /// Username validation: 3–50 chars, letters/digits/., _ and -.
        /// </summary>
        private static bool IsValidUsername(string value)
        {
            // Adjust the policy as needed
            return MyRegex().IsMatch(value);
        }

        /// <summary>
        /// Provides a compiled regular expression for validating usernames in development mode.
        /// </summary>
        /// <remarks>
        /// <para>
        /// This method is generated at compile-time by the
        /// <see cref="System.Text.RegularExpressions.GeneratedRegexAttribute"/>, producing
        /// an optimized <see cref="Regex"/> instance for high-performance validation.
        /// </para>
        /// <para>
        /// The pattern <c>^[\p{L}\p{N}._\- ]{3,50}$</c> enforces the following rules:
        /// </para>
        /// <list type="bullet">
        ///   <item><description>
        ///     Supports all Unicode letters (<c>\p{L}</c>), digits (<c>\p{N}</c>), 
        ///     dots (<c>.</c>), underscores (<c>_</c>), hyphens (<c>-</c>), and spaces (<c> </c>).
        ///   </description></item>
        ///   <item><description>
        ///     Enforces a minimum length of <b>3</b> and a maximum of <b>50</b> characters.
        ///   </description></item>
        ///   <item><description>
        ///     Rejects all other symbols (e.g., <c>@</c>, <c>#</c>, <c>$</c>, line breaks, etc.).
        ///   </description></item>
        /// </list>
        /// <para>
        /// <b>Examples of valid usernames:</b>
        /// <c>"PortOfficer"</c>, <c>"Ana Maria"</c>, <c>"Diogo Gonçalves"</c>, <c>"Tito_01"</c>.
        /// </para>
        /// <para>
        /// <b>Examples of invalid usernames:</b>
        /// <c>"@@@"</c>, <c>"ab"</c> (too short), <c>"João!"</c> (invalid symbol).
        /// </para>
        /// </remarks>
        /// <returns>
        /// A precompiled <see cref="Regex"/> instance for efficient username validation.
        /// </returns>
        [GeneratedRegex(@"^[\p{L}\p{N}._\- ]{3,50}$")]
        private static partial Regex MyRegex();
    }
}