using System;
using System.Collections.Generic;
using System.Data;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MySqlConnector;

namespace APBA_PortManagementAPI.Controllers
{
    /// <summary>
    /// API controller for managing <see cref="Resource"/> aggregates.
    /// Provides endpoints to list, retrieve, create, update (scalars/VOs), and delete resources.
    /// The POST endpoint accepts qualifications via <c>"qualifications"</c> payload items.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Produces("application/json")]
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
        /// The returned DTO expands the resource’s qualifications (id + description).
        /// </summary>
        [HttpGet]
        [ProducesResponseType(typeof(List<ResourceDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<List<ResourceDto>>> GetAllAsync()
            => Ok(await _service.GetAllAsync());

        /// <summary>
        /// Returns a single resource by its identifier.
        /// </summary>
        /// <param name="id">Resource identifier (StringId&lt;Resource&gt; string).</param>
        [HttpGet("{id}", Name = GetByIdRouteName)]
        [ProducesResponseType(typeof(ResourceDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<ResourceDto>> GetByIdAsync(string id)
        {
            var rid = new StringId<Resource>(id);
            var dto = await _service.GetByIdAsync(rid);
            return dto is null ? NotFound() : Ok(dto);
        }

        /// <summary>
        /// Creates a new resource.
        /// Qualifications are accepted only through the <c>qualifications</c> array:
        /// <c>[{ "id": "Q-RTG-OP", "description": "RTG Crane Operator" }]</c>.
        /// </summary>
        /// <param name="dto">Creation payload.</param>
        [HttpPost]
        [Consumes("application/json")]
        [ProducesResponseType(typeof(ResourceDto), StatusCodes.Status201Created)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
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
                // Example: "At least one qualification is required for a Resource."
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
        /// This endpoint does not modify qualifications.
        /// </summary>
        /// <param name="id">Resource identifier (from route).</param>
        /// <param name="dto">Updated resource data.</param>
        [HttpPut("{id}")]
        [Consumes("application/json")]
        [ProducesResponseType(typeof(ResourceDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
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
        /// </summary>
        /// <param name="id">Resource identifier (StringId&lt;Resource&gt; string).</param>
        [HttpDelete("{id}")]
        [ProducesResponseType(typeof(ResourceDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<ResourceDto>> DeleteAsync(string id)
        {
            var rid = new StringId<Resource>(id);
            var deleted = await _service.DeleteAsync(rid);
            return deleted is null ? NotFound() : Ok(deleted);
        }
    }
}
