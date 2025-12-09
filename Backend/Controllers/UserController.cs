using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.Authentication.Dtos;
using APBA_PortManagementAPI.Backend.Domain.Users.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// API controller for managing application users and their roles.
    /// </summary>
    /// <remarks>
    /// Provides endpoints to list, read, create, activate/deactivate users and manage their roles.
    /// </remarks>
    [ApiController]
    [Route("api/[controller]")]
    public sealed class UserController : ControllerBase
    {
        private readonly UserService _service;

        /// <summary>
        /// Constructor – injects the user service.
        /// </summary>
        /// <param name="service">Service handling user-related operations.</param>
        public UserController(UserService service)
        {
            _service = service;
        }

        /// <summary>
        /// GET: api/Users  
        /// Lists all users, optionally filtered by a query (email or username).
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<UserSummaryDto>>> GetAll()
        {
            var users = await _service.GetAllAsync();
            if (users.Count == 0)
                return NotFound("No users found.");
            return Ok(users);
        }

        /// <summary>
        /// GET: api/Users/{id}  
        /// Retrieves a single user by its identifier.
        /// </summary>
        /// <param name="id">User identifier (GUID).</param>
        [HttpGet("{id:guid}")]
        public async Task<ActionResult<UserSummaryDto>> GetById(Guid id)
        {
            var user = await _service.GetByIdAsync(id);
            return user is null ? NotFound($"User '{id}' not found.") : Ok(user);
        }

        /// <summary>
        /// POST: api/Users  
        /// Creates a new (inactive) user.
        /// </summary>
        /// <param name="dto">Creation payload.</param>
        [HttpPost]
        [Authorize(Roles = nameof(Role.Administrator))]
        public async Task<ActionResult<UserSummaryDto>> Create([FromBody] CreateUserDto dto)
        {
            try
            {
                var (ok, error, created) = await _service.AddAsync(dto);
                if (!ok || created is null)
                    return BadRequest(new { title = "BadRequest", detail = error });

                var (sent, sendErr) = await _service.SendActivationLinkAsync(created.Id);
                if (!sent)
                {
                    Response.Headers.Append("X-Warning", $"Activation email not sent: {sendErr}");
                }

                return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// PATCH: api/Users/{id}/deactivate  
        /// Deactivates a user with an optional reason.
        /// </summary>
        /// <param name="id">User identifier.</param>
        /// <param name="dto">Optional reason for deactivation.</param>
        [HttpPatch("{id:guid}/deactivate")]
        [Authorize(Roles = nameof(Role.Administrator))]
        [ProducesResponseType(typeof(UserSummaryDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<UserSummaryDto>> Deactivate(Guid id, [FromBody] ActivateDto? dto)
        {
            var (ok, error, user) = await _service.DeactivateAsync(id, dto?.Reason);
            return ok switch
            {
                false when error == "NotFound" => NotFound($"User '{id}' not found."),
                false => BadRequest(new { title = "BadRequest", detail = error }),
                _ => Ok(user)
            };
        }

        /// <summary>
        /// PATCH: api/Users/{id}/activate  
        /// Activates a user.
        /// </summary>
        /// <param name="id">User identifier.</param>
        [HttpPatch("{id:guid}/activate")]
        [Authorize(Roles = nameof(Role.Administrator))]
        [ProducesResponseType(typeof(UserSummaryDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<UserSummaryDto>> Activate(Guid id)
        {
            var (ok, error, user) = await _service.ActivateAsync(id);
            if (!ok && error == "NotFound") return NotFound($"User '{id}' not found.");
            return Ok(user);
        }

        /// <summary>
        /// PUT: api/Users/{id}/roles  
        /// Replaces all roles of a user.
        /// </summary>
        /// <param name="id">User identifier.</param>
        /// <param name="dto">Roles to set.</param>
        [HttpPut("{id:guid}/roles")]
        [Authorize(Roles = nameof(Role.Administrator))]
        [ProducesResponseType(typeof(UserSummaryDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<UserSummaryDto>> ReplaceRoles(Guid id, [FromBody] ReplaceRolesDto dto)
        {
            var (ok, error, user) = await _service.ReplaceRolesAsync(id, dto.Roles);
            return ok switch
            {
                false when error == "NotFound" => NotFound($"User '{id}' not found."),
                false => BadRequest(new { title = "BadRequest", detail = error }),
                _ => Ok(user)
            };
        }

        /// <summary>
        /// POST: api/Users/{id}/roles  
        /// Adds a single role to a user.
        /// </summary>
        /// <param name="id">User identifier.</param>
        /// <param name="dto">Role to add.</param>
        [HttpPost("{id:guid}/roles")]
        [Authorize(Roles = nameof(Role.Administrator))]
        [ProducesResponseType(typeof(UserSummaryDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<UserSummaryDto>> AddRole(Guid id, [FromBody] SingleRoleDto dto)
        {
            var (ok, error, user) = await _service.AddRoleAsync(id, dto.Role);
            return ok switch
            {
                false when error == "NotFound" => NotFound($"User '{id}' not found."),
                false => BadRequest(new { title = "BadRequest", detail = error }),
                _ => Ok(user)
            };
        }

        /// <summary>
        /// DELETE: api/Users/{id}/roles/{role}  
        /// Removes a role from a user.
        /// </summary>
        /// <param name="id">User identifier.</param>
        /// <param name="role">Role to remove.</param>
        [HttpDelete("{id:guid}/roles/{role}")]
        [Authorize(Roles = nameof(Role.Administrator))]
        [ProducesResponseType(typeof(UserSummaryDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<UserSummaryDto>> RemoveRole(Guid id, string role)
        {
            var (ok, error, user) = await _service.RemoveRoleAsync(id, role);
            return ok switch
            {
                false when error == "NotFound" => NotFound($"User '{id}' not found."),
                false => BadRequest(new { title = "BadRequest", detail = error }),
                _ => Ok(user)
            };
        }

        /// <summary>
        /// Submits a formal request for the rectification of personal data under GDPR Article 16.
        /// </summary>
        /// <param name="dto">
        /// The <see cref="GdprDto"/> containing the user identifier and the specific fields the user wishes to correct.
        /// </param>
        /// <returns>
        /// An <see cref="IActionResult"/> indicating the outcome of the operation:
        /// <list type="bullet">
        ///   <item><description><b>200 OK</b>: The rectification request was successfully generated and emailed to support.</description></item>
        ///   <item><description><b>400 Bad Request</b>: No changes were specified in the request body (all fields were empty).</description></item>
        ///   <item><description><b>401 Unauthorized</b>: The user is not authenticated.</description></item>
        ///   <item><description><b>404 Not Found</b>: The user ID specified in the DTO does not exist in the database.</description></item>
        /// </list>
        /// </returns>
        /// <remarks>
        /// This endpoint validates that at least one field is provided for update. 
        /// If valid, it triggers an automated email to the system administrators detailing the requested changes
        /// for manual review and processing.
        /// </remarks>
        [HttpPost("request-rectification")]
        [Authorize]
        public async Task<IActionResult> RequestRectification([FromBody] GdprDto dto)
        {
            var hasChanges = dto.OfficialName != null || 
                             dto.Phone != null || 
                             dto.Email != null || 
                             dto.CitizenId != null || 
                             dto.Nationality != null;

            if (!hasChanges)
            {
                return BadRequest("No changes requested.");
            }

            try 
            {
                await _service.RequestRectificationAsync(dto);
                return Ok(new { message = "Request sent successfully" });
            }
            catch (KeyNotFoundException)
            {
                return NotFound("User not found.");
            }
        }
        
        /// <summary>
        /// Submits a request for account deletion (Right to be Forgotten).
        /// </summary>
        /// <returns>A confirmation message.</returns>
        [HttpPost("request-deletion")]
        [Authorize]
        public async Task<IActionResult> RequestDeletion([FromBody] GdprDeletionDto dto)
        {
            try
            {
                await _service.RequestAccountDeletionAsync(dto.UserId);
                return Ok(new { message = "Deletion request logged successfully." });
            }
            catch (KeyNotFoundException)
            {
                return NotFound("User not found.");
            }
        }
    }
}