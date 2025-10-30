using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// API controller for managing <see cref="StorageArea"/> entities.
    /// </summary>
    /// <remarks>
    /// Provides endpoints for CRUD operations on storage areas,
    /// such as yards and warehouses, including capacity and location data.
    /// </remarks>
    [ApiController]
    [Route("api/[controller]")]
    public class StorageAreaController : ControllerBase
    {
        private readonly StorageAreaService _service;

        /// <summary>
        /// Initializes a new instance of the <see cref="StorageAreaController"/> class.
        /// </summary>
        /// <param name="service">The application service handling storage area operations.</param>
        public StorageAreaController(StorageAreaService service)
        {
            _service = service;
        }

        /// <summary>
        /// Retrieves all storage areas.
        /// </summary>
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<StorageAreaDto>>> GetAll()
        {
            var areas = await _service.GetAllAsync();
            
            if (areas.Count == 0)
                return NotFound("No Storage Areas have been registered.");
            
            return Ok(areas);
        }

        /// <summary>
        /// Retrieves a storage area by its identifier.
        /// </summary>
        /// <param name="id">The string identifier of the storage area.</param>
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<StorageAreaDto>> GetById(string id)
        {
            var area = await _service.GetByIdAsync(new StringId<StorageArea>(id));
            if (area == null)
                return NotFound($"Storage area with ID '{id}' not found.");

            return Ok(area);
        }

        /// <summary>
        /// Creates a new storage area.
        /// </summary>
        /// <param name="dto">The DTO containing storage area creation data.</param>
        [HttpPost]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<StorageAreaDto>> Create(CreatingStorageAreaDto dto)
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
        /// Updates an existing storage area.
        /// </summary>
        /// <param name="id">The identifier of the storage area to update.</param>
        /// <param name="dto">The updated storage area data.</param>
        [HttpPut("{id}")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<StorageAreaDto>> Update(string id, StorageAreaDto dto)
        {
            if (id != dto.Id)
                return BadRequest("The Storage Area ID cannot be changed.");

            try
            {
                var updated = await _service.UpdateAsync(dto);
                if (updated == null)
                    return NotFound($"Storage area with ID '{id}' not found.");

                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// Deletes a storage area by its identifier.
        /// </summary>
        /// <param name="id">The string identifier of the storage area to delete.</param>
        [HttpDelete("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult> Delete(string id)
        {
            try
            {
                var deleted = await _service.DeleteAsync(new StringId<StorageArea>(id));
                if (deleted == null)
                    return NotFound($"Storage area with ID '{id}' not found.");

                return Ok(deleted);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }
    }
}