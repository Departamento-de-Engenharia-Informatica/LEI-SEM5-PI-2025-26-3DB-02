using System.Security.Claims;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Domain.Authentication
{
    /// <summary>
    /// Claims transformer that reads the internal roles list for the authenticated user
    /// and appends them as <see cref="ClaimTypes.Role"/> claims.
    /// </summary>
    /// <remarks>
    /// <para>
    /// Works with both email- and username-based identities. Email is preferred if present.
    /// Email is resolved from <see cref="ClaimTypes.Email"/>, "email", "emails",
    /// or a custom namespaced claim (e.g., <c>https://apba.api/email</c>).
    /// Username is resolved from "preferred_username", "upn", "nickname", "name",
    /// or <see cref="ClaimsIdentity.Name"/> (when it does not look like an email).
    /// </para>
    /// <para>
    /// This implementation targets the consolidated user row model where a single
    /// <c>UserRole</c> record holds a <c>List&lt;string&gt; Roles</c> plus a profile-level
    /// <c>IsActive</c>. If the profile is inactive or the list is empty, no roles are added.
    /// </para>
    /// </remarks>
    public sealed class DbRolesClaimsTransformation : IClaimsTransformation
    {
        private readonly APBA_PortManagementDbContext _db;

        /// <summary>
        /// Claim namespace used by the IdP action to emit custom claims in the access token.
        /// Must match the namespace configured in Auth0 (e.g., <c>https://apba.api/</c>).
        /// </summary>
        private const string ClaimNamespace = "https://apba.api/";
        public const string InactiveUserKey = "InactiveUserReason";
        private readonly IHttpContextAccessor _http;

        public DbRolesClaimsTransformation(APBA_PortManagementDbContext db, IHttpContextAccessor http)
        {
            _db = db;
            _http = http;
        }

        /// <summary>
        /// Appends role claims from the consolidated <c>UserRoles</c> row (list model)
        /// to the authenticated principal.
        /// </summary>
        public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
        {
            // Only act on authenticated identities
            if (principal.Identity is not ClaimsIdentity { IsAuthenticated: true } identity)
                return principal;

            // Resolve identity keys (prefer email)
            var emailStr = ResolveEmail(principal);
            var username = emailStr is null ? ResolveUsername(principal) : null;

            // Load single consolidated row
            UserRole? userRow = null;

            if (!string.IsNullOrWhiteSpace(emailStr))
            {
                var email = Email.Create(emailStr);
                userRow = await _db.UserRoles.AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Email == email);
            }
            else if (!string.IsNullOrWhiteSpace(username))
            {
                userRow = await _db.UserRoles.AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Username == username);
            }
            
            // If no user, just return: will continue with no roles.
            if (userRow is null)
                return principal;

            // If user is inactive: block entire request
            // <-- AQUI: marcar inativo e sair sem lançar exceção
            if (!userRow.IsActive)
            {
                _http.HttpContext?.Items.TryAdd(InactiveUserKey,
                    userRow.DeactivationReason ?? "Your account is inactive. Contact system administration.");
                return principal;
            }

            // Convert enum roles to strings, distinct case-insensitive
            var roles = userRow.Roles
                .Select(r => r.ToString())
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (roles.Count == 0) return principal;

            // Add only missing claims
            var existing = identity.FindAll(ClaimTypes.Role)
                                   .Select(c => c.Value)
                                   .ToHashSet(StringComparer.OrdinalIgnoreCase);

            foreach (var role in roles.Where(role => !existing.Contains(role)))
            {
                identity.AddClaim(new Claim(ClaimTypes.Role, role));
            }

            return principal;
        }

        /// <summary>
        /// Attempts to resolve the user's email from standard and namespaced claims.
        /// Returns <c>null</c> if none is present.
        /// </summary>
        private static string? ResolveEmail(ClaimsPrincipal principal)
        {
            var email =
                principal.FindFirst(ClaimTypes.Email)?.Value ??
                principal.FindFirst("email")?.Value ??
                principal.FindFirst("emails")?.Value ??
                principal.FindFirst($"{ClaimNamespace}email")?.Value;

            return string.IsNullOrWhiteSpace(email) ? null : email;
        }

        /// <summary>
        /// Attempts to resolve the user's username from common claims and falls back to
        /// <see cref="ClaimsIdentity.Name"/> if it does not look like an email.
        /// Returns <c>null</c> if none is suitable.
        /// </summary>
        private static string? ResolveUsername(ClaimsPrincipal principal)
        {
            var username =
                principal.FindFirst("preferred_username")?.Value ??
                principal.FindFirst("upn")?.Value ??
                principal.FindFirst("nickname")?.Value ??
                principal.FindFirst("name")?.Value;

            if (!string.IsNullOrWhiteSpace(username))
                return username;

            var name = principal.Identity?.Name;
            return !string.IsNullOrWhiteSpace(name) && !name.Contains('@') ? name : null;
        }
    }
}