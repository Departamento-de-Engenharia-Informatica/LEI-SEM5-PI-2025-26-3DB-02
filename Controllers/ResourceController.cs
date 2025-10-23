using Microsoft.AspNetCore.Mvc;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Controllers
{
    /// <summary>
    /// API controller for managing port resources (e.g., cranes, trucks).
    /// Provides endpoints to create, read, update and delete Resources.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class ResourceController : ControllerBase
    {
        private readonly ResourceService _service;

        /// <summary>
        /// Initializes a new instance of <see cref="ResourceController"/>.
        /// </summary>
        /// <param name="service">Application service handling Resource operations.</param>
        public ResourceController(ResourceService service)
        {
            _service = service ?? throw new ArgumentNullException(nameof(service));
        }

        /// <summary>
        /// Retrieves all resources.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<ResourceDto>>> GetAllAsync()
        {
            var result = await _service.GetAllAsync();
            return Ok(result);
        }

        /// <summary>
        /// Retrieves a single resource by its identifier.
        /// </summary>
        /// <param name="id">Resource identifier (string form of StringId&lt;Resource&gt;).</param>
        [HttpGet("{id}", Name = "GetResourceById")]
        public async Task<ActionResult<ResourceDto>> GetByIdAsync(string id)
        {
            var rid = new StringId<Resource>(id);
            var resource = await _service.GetByIdAsync(rid);
            if (resource is null)
                return NotFound($"Resource with ID '{id}' not found.");

            return Ok(resource);
        }

        /// <summary>
        /// Creates a new resource.
        /// </summary>
        /// <param name="dto">Payload with resource type and quantity.</param>
        [HttpPost]
        public async Task<ActionResult<ResourceDto>> CreateAsync([FromBody] CreatingResourceDto dto)
        {
            if (dto is null) return BadRequest("Body payload is required.");
            if (string.IsNullOrWhiteSpace(dto.Name)) return BadRequest("Name is required.");
            if (string.IsNullOrWhiteSpace(dto.ResourceType)) return BadRequest("ResourceType is required.");

            try
            {
                var created = await _service.AddAsync(dto);
                // Use the named route so ASP.NET can resolve the location header correctly.
                return CreatedAtRoute("GetResourceById", new { id = created.Id }, created);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        /// <summary>
        /// Updates an existing resource (type and/or quantity).
        /// </summary>
        /// <param name="id">Identifier in the URL.</param>
        /// <param name="dto">Updated values for the resource.</param>
        [HttpPut("{id}")]
        public async Task<ActionResult<ResourceDto>> UpdateAsync(string id, [FromBody] ResourceDto dto)
        {
            if (dto is null) return BadRequest("Body payload is required.");
            if (!string.Equals(id, dto.Id, StringComparison.Ordinal))
                return BadRequest("ID mismatch between URL and body.");
            if (string.IsNullOrWhiteSpace(dto.Name)) return BadRequest("Name is required.");
            if (string.IsNullOrWhiteSpace(dto.ResourceType)) return BadRequest("ResourceType is required.");
            if (string.IsNullOrWhiteSpace(dto.Availability)) return BadRequest("Availability is required.");

            try
            {
                var rid = new StringId<Resource>(id);
                var updated = await _service.UpdateAsync(rid, dto);
                if (updated is null)
                    return NotFound($"Resource with ID '{id}' not found.");

                return Ok(updated);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        /// <summary>
        /// Deletes a resource by its identifier.
        /// </summary>
        /// <param name="id">Identifier in the URL.</param>
        [HttpDelete("{id}")]
        public async Task<ActionResult<ResourceDto>> DeleteAsync(string id)
        {
            var rid = new StringId<Resource>(id);
            var deleted = await _service.DeleteAsync(rid);
            if (deleted is null)
                return NotFound($"Resource with ID '{id}' not found.");

            return Ok(deleted);
        }
    }
}
