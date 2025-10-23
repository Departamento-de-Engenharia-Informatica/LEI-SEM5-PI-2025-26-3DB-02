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
    /// HTTP API for managing port resources.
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
        /// Lists all resources (DTO includes Qualifications).
        /// </summary>
        [HttpGet]
        [ProducesResponseType(typeof(List<ResourceDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<List<ResourceDto>>> GetAllAsync()
            => Ok(await _service.GetAllAsync());

        /// <summary>
        /// Gets a single resource by its identifier.
        /// </summary>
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
        /// Accepts qualifications only via "qualifications": [{ "id": "...", "description": "..." }].
        /// </summary>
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
                // Includes: "At least one qualification is required for a Resource."
                return BadRequest(new ProblemDetails
                {
                    Title = "Validation error",
                    Detail = ex.Message,
                    Status = StatusCodes.Status400BadRequest
                });
            }
        }

        /// <summary>
        /// Full update of scalar/value-object fields for a resource.
        /// Note: this endpoint does NOT modify qualifications.
        /// </summary>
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
        /// Deletes a resource by id.
        /// </summary>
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
