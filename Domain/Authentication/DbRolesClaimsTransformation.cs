using System.Security.Claims;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Domain.Authentication
{
    /// <summary>
    /// Injects role claims into the authenticated <see cref="ClaimsPrincipal"/> 
    /// based on the user's email and corresponding role assignments stored in the database.
    /// </summary>
    /// <remarks>
    /// <para>
    /// This class implements <see cref="IClaimsTransformation"/> and is automatically invoked
    /// by the ASP.NET Core authentication pipeline after a user is authenticated.
    /// </para>
    /// <para>
    /// It retrieves the user's email from the authentication claims (from either 
    /// <c>ClaimTypes.Email</c>, <c>"email"</c>, or <see cref="ClaimsIdentity.Name"/>)
    /// and looks up all roles associated with that email in the database.
    /// </para>
    /// <para>
    /// For each role found, if it is not already present in the user's claims, a new 
    /// <see cref="Claim"/> of type <see cref="ClaimTypes.Role"/> is added to the identity.
    /// </para>
    /// <para>
    /// This transformation allows authorization attributes such as 
    /// <c>[Authorize(Roles = "Administrator")]</c> to function properly
    /// without requiring roles to be included in the authentication token itself.
    /// </para>
    /// </remarks>
    public class DbRolesClaimsTransformation : IClaimsTransformation
    {
        private readonly APBA_PortManagementDbContext _db;

        /// <summary>
        /// Initializes a new instance of the <see cref="DbRolesClaimsTransformation"/> class.
        /// </summary>
        /// <param name="db">The EF Core database context used to query user-role assignments.</param>
        public DbRolesClaimsTransformation(APBA_PortManagementDbContext db)
        {
            _db = db;
        }

        /// <summary>
        /// Enriches the authenticated principal with role claims retrieved from the database.
        /// </summary>
        /// <param name="principal">The authenticated user principal.</param>
        /// <returns>
        /// A <see cref="ClaimsPrincipal"/> instance containing the same identity plus any additional
        /// role claims resolved from the database.
        /// </returns>
        public async Task<ClaimsPrincipal> TransformAsync(ClaimsPrincipal principal)
        {
            // Skip if the user is not authenticated
            if (principal.Identity?.IsAuthenticated != true)
                return principal;

            // Attempt to resolve the user's email from various claim types
            var emailStr = principal.FindFirst(ClaimTypes.Email)?.Value
                           ?? principal.FindFirst("email")?.Value
                           ?? principal.Identity?.Name;

            if (string.IsNullOrWhiteSpace(emailStr))
                return principal;

            // Convert the raw email string into a validated Email value object
            var email = Email.Create(emailStr);

            // Retrieve all roles assigned to this email from the database
            var roles = await _db.UserRoles
                .Where(x => x.Email == email) // ValueConverter handles Email comparison
                .Select(x => x.RoleName)
                .ToListAsync();

            if (roles.Count == 0)
                return principal;

            // Add role claims only if they don't already exist in the identity
            var identity = (ClaimsIdentity)principal.Identity!;
            var existing = identity.FindAll(ClaimTypes.Role)
                                   .Select(c => c.Value)
                                   .ToHashSet(StringComparer.OrdinalIgnoreCase);

            foreach (var role in roles.Where(r => !existing.Contains(r)))
                identity.AddClaim(new Claim(ClaimTypes.Role, role));

            return principal;
        }
    }
}