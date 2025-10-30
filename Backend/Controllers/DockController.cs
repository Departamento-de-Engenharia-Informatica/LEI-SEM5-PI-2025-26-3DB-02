using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// API controller for managing docks inside the port.
    /// </summary>
    /// <remarks>
    /// Provides CRUD endpoints for docks, including name, dimensions, 
    /// location, availability, and unavailability window management.
    /// </remarks>
    [ApiController]
    [Route("api/[controller]")]
    public class DockController : ControllerBase
    {
        private readonly DockService _service;

        /// <summary>
        /// Constructor – injects the dock service.
        /// </summary>
        /// <param name="service">Service handling dock-related operations.</param>
        public DockController(DockService service)
        {
            _service = service;
        }

        /// <summary>
        /// GET: api/Dock  
        /// Retrieves all docks in the system.
        /// </summary>
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<DockDto>>> GetAll()
        {
            var docks = await _service.GetAllAsync();

            if (docks.Count == 0)
                return NotFound("No Docks have been registered.");

            return Ok(docks);
        }

        /// <summary>
        /// GET: api/Dock/{id}  
        /// Retrieves a specific dock by its ID.
        /// </summary>
        /// <param name="id">The dock identifier as a string.</param>
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<DockDto>> GetById(string id)
        {
            var dock = await _service.GetByIdAsync(new StringId<Dock>(id));
            if (dock == null)
                return NotFound($"Dock with ID '{id}' not found.");

            return Ok(dock);
        }

        /// <summary>
        /// POST: api/Dock  
        /// Creates a new dock.
        /// </summary>
        /// <param name="dto">Data Transfer Object containing dock information.</param>
        [HttpPost]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<DockDto>> Create(CreatingDockDto dto)
        {
            try
            {
                var created = await _service.AddAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// PUT: api/Dock/{id}  
        /// Updates an existing dock.
        /// </summary>
        /// <param name="id">The dock ID to update.</param>
        /// <param name="dto">The updated dock data.</param>
        [HttpPut("{id}")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<DockDto>> Update(string id, DockDto dto)
        {
            if (id != dto.Id)
                return BadRequest("The Dock ID cannot be changed.");

            try
            {
                var updated = await _service.UpdateAsync(dto);
                if (updated == null)
                    return NotFound($"Dock with ID '{id}' not found.");

                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// DELETE: api/Dock/{id}  
        /// Deletes a dock by its ID.
        /// </summary>
        /// <param name="id">The dock ID to delete.</param>
        [HttpDelete("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult> Delete(string id)
        {
            try
            {
                var deleted = await _service.DeleteAsync(new StringId<Dock>(id));
                if (deleted == null)
                    return NotFound($"Dock with ID '{id}' not found.");

                return Ok(deleted);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }
        
        /// <summary>
        /// GET: api/Dock/by-name/{name}
        /// Retrieves all docks that match (partially) a given name.
        /// </summary>
        [HttpGet("by-name/{name}")]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<DockDto>>> GetByName(string name)
        {
            var docks = await _service.GetByNameAsync(name);
            if (docks.Count == 0)
                return NotFound($"No docks found with name containing '{name}'.");
            return Ok(docks);
        }

        /// <summary>
        /// GET: api/Dock/by-vesseltype/{vesselTypeName}
        /// Retrieves all docks that allow a specific vessel type.
        /// </summary>
        [HttpGet("by-vesseltype/{vesselTypeName}")]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<DockDto>>> GetByVesselType(string vesselTypeName)
        {
            var docks = await _service.GetByVesselTypeAsync(vesselTypeName);
            if (docks.Count == 0)
                return NotFound($"No docks found that allow vessel type '{vesselTypeName}'.");
            return Ok(docks);
        }
        
        /// <summary>
        /// GET: api/Dock/by-location?terminal={terminal}&berth={berth}
        /// Retrieves all docks at a specific terminal and optional berth.
        /// </summary>
        [HttpGet("by-location")]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<DockDto>>> GetByLocation([FromQuery] string terminal, [FromQuery] string berth)
        {
            var docks = await _service.GetByLocationAsync(terminal, berth);
            if (docks.Count != 0) return Ok(docks);
            var where = $"terminal '{terminal}' and berth '{berth}'";
            return NotFound($"No docks found for {where}.");
        }
    }
}