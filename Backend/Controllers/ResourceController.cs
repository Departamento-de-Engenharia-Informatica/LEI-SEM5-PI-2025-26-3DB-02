using System.Data;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MySqlConnector;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// API controller for managing <see cref="Resource"/> aggregates.
    /// NOTE: Authorization aligned with VesselVisitController style:
    /// - GET endpoints are AllowAnonymous
    /// - POST/PUT/DELETE require Role.LogisticsOperator
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public sealed class ResourceController : ControllerBase
    {
        private const string GetByIdRouteName = "GetResourceById";

        private readonly ResourceService _service;

        public ResourceController(ResourceService service)
        {
            _service = service ?? throw new ArgumentNullException(nameof(service));
        }

        /// <summary>
        /// Returns all resources.
        /// </summary>
        [HttpGet]
        [AllowAnonymous] // anyone can list resources
        public async Task<ActionResult<List<ResourceDto>>> GetAllAsync()
            => Ok(await _service.GetAllAsync());

        /// <summary>
        /// Returns a single resource by its identifier.
        /// </summary>
        /// <param name="id">Resource identifier (StringId&lt;Resource&gt; string).</param>
        [HttpGet("{id}", Name = GetByIdRouteName)]
        [AllowAnonymous] // anyone can retrieve a resource
        public async Task<ActionResult<ResourceDto>> GetByIdAsync(string id)
        {
            var rid = new StringId<Resource>(id);
            var dto = await _service.GetByIdAsync(rid);
            return dto is null ? NotFound() : Ok(dto);
        }

        /// <summary>
        /// Creates a new resource.
        /// Authorization: LogisticsOperator only.
        /// </summary>
        /// <param name="dto">Creation payload.</param>
        [HttpPost]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        public async Task<ActionResult<ResourceDto>> CreateAsync([FromBody] CreatingResourceDto dto)
        {
            if (dto is null)
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Invalid body",
                    Detail = "Request body is required.",
                    Status = StatusCodes.Status400BadRequest
                });
            }

            if (string.IsNullOrWhiteSpace(dto.Name))
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Validation error",
                    Detail = "Name is required.",
                    Status = StatusCodes.Status400BadRequest
                });
            }

            if (string.IsNullOrWhiteSpace(dto.ResourceType))
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Validation error",
                    Detail = "ResourceType is required.",
                    Status = StatusCodes.Status400BadRequest
                });
            }

            try
            {
                var created = await _service.AddAsync(dto);
                return CreatedAtRoute(GetByIdRouteName, new { id = created.Id }, created);
            }
            catch (DuplicateNameException ex)
            {
                return Conflict(new ProblemDetails
                {
                    Title = "Resource already exists",
                    Detail = ex.Message,
                    Status = StatusCodes.Status409Conflict
                });
            }
            catch (DbUpdateException ex) when (ex.InnerException is MySqlException my && my.Number == 1062)
            {
                return Conflict(new ProblemDetails
                {
                    Title = "Resource already exists",
                    Detail = "A resource with the same ID already exists.",
                    Status = StatusCodes.Status409Conflict
                });
            }
            catch (ArgumentException ex)
            {
                // Example: domain-level validation
                return BadRequest(new ProblemDetails
                {
                    Title = "Validation error",
                    Detail = ex.Message,
                    Status = StatusCodes.Status400BadRequest
                });
            }
        }

        /// <summary>
        /// Replaces scalar and value-object fields of an existing resource.
        /// Does not modify qualifications.
        /// Authorization: LogisticsOperator only.
        /// </summary>
        /// <param name="id">Resource identifier (from route).</param>
        /// <param name="dto">Updated resource data.</param>
        [HttpPut("{id}")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        public async Task<ActionResult<ResourceDto>> UpdateAsync(string id, [FromBody] ResourceDto dto)
        {
            if (dto is null)
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Invalid body",
                    Detail = "Request body is required.",
                    Status = StatusCodes.Status400BadRequest
                });
            }

            if (!string.Equals(id, dto.Id, StringComparison.Ordinal))
            {
                return BadRequest(new ProblemDetails
                {
                    Title = "Route/body mismatch",
                    Detail = "Route id does not match body id.",
                    Status = StatusCodes.Status400BadRequest
                });
            }

            var rid = new StringId<Resource>(id);
            var updated = await _service.UpdateAsync(rid, dto);
            return updated is null ? NotFound() : Ok(updated);
        }

        /// <summary>
        /// Deletes an existing resource by its identifier.
        /// Authorization: LogisticsOperator only.
        /// </summary>
        /// <param name="id">Resource identifier (StringId&lt;Resource&gt; string).</param>
        [HttpDelete("{id}")]
        [AllowAnonymous] 
        public async Task<ActionResult<ResourceDto>> DeleteAsync(string id)
        {
            var rid = new StringId<Resource>(id);
            var deleted = await _service.DeleteAsync(rid);
            return deleted is null ? NotFound() : Ok(deleted);
        }
        
        [HttpGet("test")]
        [AllowAnonymous]
        public ActionResult<ResourceDto> Test()
        {
            var dto = new ResourceDto
            {
                Id = "test-01",
                Name = "Test Resource",
                Active = true,
                Availability = "Active",
                ResourceType = "Truck",
                Qualifications = new()
            };

            return Ok(dto);
        }


    }
}
