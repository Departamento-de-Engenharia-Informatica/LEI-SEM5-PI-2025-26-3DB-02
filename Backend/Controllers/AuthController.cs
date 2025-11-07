using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using APBA_PortManagementAPI.Backend.Domain.Authentication;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// Provides endpoints related to authentication and user identity.
    /// </summary>
    /// <remarks>
    /// This controller exposes data about the currently authenticated user,
    /// including email, roles, and activation status.
    /// All endpoints require authentication via JWT (Auth0).
    /// </remarks>
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        /// <summary>
        /// Returns details about the currently authenticated user.
        /// </summary>
        /// <remarks>
        /// The response contains email, roles and whether the user is active within the application.
        /// <br /><br />
        /// If the domain system marks the user as inactive (e.g. they have been deactivated
        /// while still having a valid Auth0 token), the request returns <c>403 Forbidden</c>.
        /// </remarks>
        /// <returns>A 200 OK response with user data, or 403 if the account is inactive.</returns>
        [HttpGet("me")]
        [Authorize]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        public IActionResult Me()
        {
            // Check if user is marked inactive in the domain system
            if (HttpContext.Items.TryGetValue(DbRolesClaimsTransformation.InactiveUserKey, out var reason))
            {
                return StatusCode(StatusCodes.Status403Forbidden, new
                {
                    title  = "Inactive",
                    status = 403,
                    detail = reason?.ToString() ?? "Your account is inactive. Contact system administration."
                });
            }

            // Extract the user's email from Auth0 issued claims (supporting multiple claim styles)
            var email =
                User.FindFirst(ClaimTypes.Email)?.Value ??
                User.FindFirst("email")?.Value ??
                User.FindFirst("emails")?.Value ??
                User.FindFirst("https://apba.api/email")?.Value;

            // Extract unique role claims
            var roles = User.FindAll(ClaimTypes.Role)
                .Select(c => c.Value)
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToArray();

            return Ok(new
            {
                email,
                roles,
                active = true
            });
        }
    }
}
