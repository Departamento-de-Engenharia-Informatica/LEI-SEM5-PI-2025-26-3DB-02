using System.Security.Claims;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Domain.Authentication
{
    /// <summary>
    /// Enriches an authenticated user principal with role claims retrieved from the database.
    /// </summary>
    /// <remarks>
    /// <para>
    /// This class implements <see cref="IClaimsTransformation"/> and runs automatically after
    /// authentication succeeds. It adds role claims (<see cref="ClaimTypes.Role"/>) based on
    /// the user's identity stored in the database (<c>UserRoles</c> table).
    /// </para>
    /// <para>
    /// Supports both <b>email-based</b> and <b>username-based</b> authentication:
    /// </para>
    /// <list type="bullet">
    ///   <item><description><b>Email:</b> extracted from <c>ClaimTypes.Email</c> or the <c>"email"</c> claim.</description></item>
    ///   <item><description><b>Username:</b> extracted from the <c>"preferred_username"</c> claim, 
    ///   or from <see cref="ClaimsIdentity.Name"/> if it’s not an email address.</description></item>
    /// </list>
    /// <para>
    /// Each valid role found in the database is converted into a <see cref="Claim"/> of type 
    /// <see cref="ClaimTypes.Role"/>, allowing ASP.NET Core authorization attributes such as
    /// <c>[Authorize(Roles = "Administrator")]</c> to work seamlessly.
    /// </para>
    /// </remarks>
    public class DbRolesClaimsTransformation : IClaimsTransformation
    {
        private readonly APBA_PortManagementDbContext _db;

        /// <summary>
        /// Initializes a new instance of the <see cref="DbRolesClaimsTransformation"/> class.
        /// </summary>
        /// <param name="db">The EF Core database context used to query role assignments.</param>
        public DbRolesClaimsTransformation(APBA_PortManagementDbContext db)
        {
            _db = db;
        }

        /// <summary>
        /// Transforms the given <see cref="ClaimsPrincipal"/> by appending additional role claims
        /// retrieved from the <c>UserRoles</c> table, based on the authenticated user's identity.
        /// </summary>
        /// <param name="principal">The authenticated user principal.</param>
        /// <returns>
        /// A <see cref="ClaimsPrincipal"/> enriched with role claims if any are found.
        /// </returns>
        public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
        {
            // Skip transformation if the user is not authenticated
            if (principal.Identity?.IsAuthenticated != true)
                return principal;

            // Attempt to read the user's email (from standard claim types)
            var emailStr = principal.FindFirst(ClaimTypes.Email)?.Value
                           ?? principal.FindFirst("email")?.Value;

            // Attempt to read the username (from a custom claim)
            var username = principal.FindFirst("preferred_username")?.Value;

            // Fallback to the Name property if neither email nor username is explicitly present
            var name = principal.Identity?.Name;

            // We'll define a query variable that will later select roles for the identified user
            IQueryable<string> q;

            // --- Lookup by email ----------------------------------------------
            if (!string.IsNullOrWhiteSpace(emailStr))
            {
                // Convert raw string to strongly typed Email value object
                var email = Email.Create(emailStr);

                // Query UserRoles table for roles associated with this email
                q = _db.UserRoles
                       .Where(x => x.Email == email)
                       .Select(x => x.RoleName);
            }
            
            // --- Lookup by username -------------------------------------------
            
            else
            {
                // Determine which username to use:
                // Prefer the explicit claim, fallback to Name if it looks like a username
                var effectiveUsername = !string.IsNullOrWhiteSpace(username)
                    ? username
                    : (!string.IsNullOrWhiteSpace(name) && !name.Contains('@') ? name : null);

                // If we still don't have a valid username, return the principal unchanged
                if (string.IsNullOrWhiteSpace(effectiveUsername))
                    return principal;

                // Query UserRoles table for roles associated with this username
                q = _db.UserRoles
                       .Where(x => x.Username == effectiveUsername)
                       .Select(x => x.RoleName);
            }

            // Execute query and ensure roles are distinct
            var roles = await q.Distinct().ToListAsync();

            // If no roles found, nothing to enrich
            if (roles.Count == 0)
                return principal;

            // Cast the identity to ClaimsIdentity to add new claims
            var identity = (ClaimsIdentity)principal.Identity!;

            // Collect already-existing roles to prevent duplicates
            var existing = identity.FindAll(ClaimTypes.Role)
                                   .Select(c => c.Value)
                                   .ToHashSet(StringComparer.OrdinalIgnoreCase);

            // Add each missing role as a new claim
            foreach (var role in roles.Where(role => !existing.Contains(role)))
            {
                identity.AddClaim(new Claim(ClaimTypes.Role, role));
            }

            // Return the same principal (now enriched with roles)
            return principal;
        }
    }
}