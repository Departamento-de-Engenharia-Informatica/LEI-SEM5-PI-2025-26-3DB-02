using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.Authentication.Dtos;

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
                    title = "Inactive",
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

        private readonly UserService _userService;

        /// <summary>
        /// Initializes a new instance of the <see cref="AuthController"/> class.
        /// </summary>
        /// <param name="userService">
        /// The <see cref="UserService"/> responsible for handling user activation and authentication logic.
        /// </param>
        public AuthController(UserService userService) => _userService = userService;

        /// <summary>
        /// Represents the payload received from the frontend for account activation.
        /// </summary>
        public sealed class ActivationRequest
        {
            /// <summary>
            /// The raw activation token received from the activation link.
            /// </summary>
            public string Token { get; set; } = default!;
        }

        /// <summary>
        /// POST: api/Auth/activate  
        /// Requires an **authenticated user** (via IAM JWT).  
        /// Validates the activation token and activates the associated user account.
        /// </summary>
        /// <param name="req">The activation request containing the raw activation token.</param>
        /// <returns>
        /// Returns an <see cref="IActionResult"/> indicating the result of the activation attempt:
        /// <list type="bullet">
        ///   <item><description><b>200 OK</b> — The user account was successfully activated, returning a <see cref="UserSummaryDto"/>.</description></item>
        ///   <item><description><b>400 Bad Request</b> — The provided token was missing, invalid, expired, or already used.</description></item>
        ///   <item><description><b>401 Unauthorized</b> — The authenticated user does not match the token identity.</description></item>
        /// </list>
        /// </returns>
        /// <remarks>
        /// This endpoint performs the following steps:
        /// <list type="number">
        ///   <item><description>Ensures that the request contains a non-empty activation token.</description></item>
        ///   <item><description>Delegates token validation and user activation to <see cref="UserService.ActivateWithTokenAsync"/>.</description></item>
        ///   <item><description>Handles all known activation failure cases explicitly with descriptive error messages.</description></item>
        ///   <item><description>Returns the activated user summary on success.</description></item>
        /// </list>
        /// </remarks>
        [HttpPost("activate")]
        [Authorize] // Requires JWT from the IAM system
        [ProducesResponseType(typeof(UserSummaryDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> Activate([FromBody] ActivationRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.Token))
                return BadRequest(new { title = "BadRequest", detail = "Missing token." });

            var (ok, error, user) = await _userService.ActivateWithTokenAsync(req.Token);
            if (!ok)
            {
                return error switch
                {
                    "InvalidToken" => BadRequest(new
                        { title = "Invalid token", detail = "The provided activation link is invalid." }),
                    "Expired" => BadRequest(new
                        { title = "Expired token", detail = "This activation link has expired. Request a new one." }),
                    "AlreadyUsed" => BadRequest(new
                        { title = "Already used", detail = "This activation link was already used." }),
                    "IdentityMismatch" => Unauthorized(new
                    {
                        title = "Identity mismatch", detail = "Authenticated user does not match the activation link."
                    }),
                    "NotFound" => BadRequest(new { title = "Not found", detail = "User not found for this token." }),
                    _ => BadRequest(new { title = "BadRequest", detail = error })
                };
            }

            return Ok(user);
        }
        
        /// <summary>
        /// Returns user details specifically for the User Profile page, regardless of activation status.
        /// </summary>
        /// <remarks>
        /// Unlike /me, this endpoint does NOT return 403 if the user is inactive.
        /// It returns the `active` status and `deactivationReason` so the frontend can display it.
        /// </remarks>
        [HttpGet("me-profile")]
        [Authorize]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> MeProfile()
        {
            var email =
                User.FindFirst(ClaimTypes.Email)?.Value ??
                User.FindFirst("email")?.Value ??
                User.FindFirst("emails")?.Value ??
                User.FindFirst("https://apba.api/email")?.Value;

            if (string.IsNullOrEmpty(email))
            {
                return BadRequest("Email claim not found in token.");
            }

            var userDto = await _userService.GetByEmailAsync(email); 

            if (userDto == null)
            {
                var roles = User.FindAll(ClaimTypes.Role).Select(c => c.Value).ToArray();
                return Ok(new
                {
                    email,
                    roles,
                    active = false,
                    deactivationReason = "User not found in local database."
                });
            }

            return Ok(new
            {
                email = userDto.Email,
                username = userDto.Username,
                active = userDto.IsActive,
                deactivationReason = userDto.DeactivationReason,
                activatedAt = userDto.ActivatedAtUtc,
                deactivatedAt = userDto.DeactivatedAtUtc,
                roles = userDto.Roles
            });
        }
    }
}