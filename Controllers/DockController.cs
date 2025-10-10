using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Controllers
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
        public async Task<ActionResult<IEnumerable<DockDto>>> GetAll()
        {
            var docks = await _service.GetAllAsync();
            return Ok(docks);
        }

        /// <summary>
        /// GET: api/Dock/{id}  
        /// Retrieves a specific dock by its ID.
        /// </summary>
        /// <param name="id">The dock identifier as a string.</param>
        [HttpGet("{id}")]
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
        public async Task<ActionResult<DockDto>> Update(string id, DockDto dto)
        {
            if (id != dto.Id)
                return BadRequest("ID in URL does not match DTO ID.");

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
    }
}