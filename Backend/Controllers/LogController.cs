using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using APBA_PortManagementAPI.Backend.Domain.Logging;
using System.Security.Claims;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// Data Transfer Object (DTO) for receiving access log requests from the client application.
    /// </summary>
    public sealed record AccessLogRequestDto(string TargetUrl, string Result, string Reason);

    /// <summary>
    /// Data Transfer Object (DTO) used to receive a dock reassignment log request.
    /// It captures the state change and the technical justification for audit purposes.
    /// </summary>
    public sealed record RebalanceLogRequestDto(
        string VisitId,
        string VesselImo,
        string OriginalDock,
        string UpdatedDock,
        string Reason
    );

    /// <summary>
    /// Controller responsible for receiving client-side access events and persisting them 
    /// via the <see cref="LogService"/>.
    /// </summary>
    [ApiController]
    [Route("api/logs")]
    [Authorize] // Ensures only authenticated users can send logs
    public class LogController : ControllerBase
    {
        private readonly LogService _logService;

        /// <summary>
        /// Claim namespace used by Auth0 for custom claims (must match the configuration).
        /// </summary>
        private const string ClaimNamespace = "https://apba.api/";

        /// <summary>
        /// Initializes a new instance of the <see cref="LogController"/> class.
        /// </summary>
        /// <param name="logService">The service used to persist access logs.</param>
        public LogController(LogService logService) => _logService = logService;

        /// <summary>
        /// Attempts to resolve the user's email from standard and namespaced claims present 
        /// in the authenticated principal (JWT).
        /// </summary>
        /// <param name="principal">The claims principal representing the authenticated user.</param>
        /// <returns>The user's email address if found; otherwise, <c>null</c>.</returns>
        private string? ResolveEmail(ClaimsPrincipal principal)
        {
            var email =
                principal.FindFirst(ClaimTypes.Email)?.Value ??
                principal.FindFirst("email")?.Value ??
                principal.FindFirst("emails")?.Value ??
                principal.FindFirst($"{ClaimNamespace}email")?.Value;

            return string.IsNullOrWhiteSpace(email) ? null : email;
        }

        /// <summary>
        /// Receives an access attempt event from the Frontend (Angular Guards or specific components).
        /// </summary>
        /// <param name="dto">The log data, including URL, result, and reason.</param>
        /// <returns>A 204 No Content response on successful logging.</returns>
        [HttpPost("access-attempt")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> LogAccessAttempt([FromBody] AccessLogRequestDto dto)
        {
            // Extract the user's identity securely from the validated JWT token
            var userEmail = ResolveEmail(User);

            // If the token is valid but lacks the email claim (should not happen with proper Auth0 setup)
            if (string.IsNullOrWhiteSpace(userEmail))
            {
                return Unauthorized(new
                {
                    title = "Unauthorized",
                    detail = "User token is valid but primary identity claim (email) is missing."
                });
            }

            // Persist the log entry using the LogService
            await _logService.LogAccessAttemptAsync(
                userEmail,
                dto.TargetUrl,
                dto.Result,
                dto.Reason
            );

            return NoContent(); // 204 response is standard for logging actions
        }

        /// <summary>
        /// Receives and persists a dock reassignment log triggered by the rebalancing process.
        /// </summary>
        /// <param name="dto">The data transfer object containing reassignment details and technical justification.</param>
        /// <returns>
        /// A <c>204 No Content</c> response if the log is successfully persisted; 
        /// otherwise, <c>401 Unauthorized</c> if the officer's identity cannot be resolved.
        /// </returns>
        /// <remarks>
        /// This endpoint securely resolves the officer's email from the JWT claims before 
        /// calling the internal logging service to finalize the audit trail.
        /// </remarks>
        [HttpPost("rebalance-action")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status401Unauthorized)]
        public async Task<IActionResult> LogRebalanceAction([FromBody] RebalanceLogRequestDto dto)
        {
            // 1. Resolve the officer's identity from the authenticated JWT principal
            var email = ResolveEmail(User);

            // 2. Ensure the identity exists before proceeding with the audit entry
            if (string.IsNullOrEmpty(email))
                return Unauthorized(new { title = "Unauthorized", detail = "Identity claim missing." });

            // 3. Delegate the persistence logic and ID resolution to the LogService
            await _logService.LogReassignmentAsync(
                email,
                dto.VisitId,
                dto.VesselImo,
                dto.OriginalDock,
                dto.UpdatedDock,
                dto.Reason
            );

            return NoContent();
        }
    }
}