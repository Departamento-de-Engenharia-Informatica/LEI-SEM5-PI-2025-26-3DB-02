using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// API controller responsible for managing vessel types.
    /// Provides endpoints for creating, retrieving, updating, and deleting vessel types.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class VesselTypeController : ControllerBase
    {
        private readonly VesselTypeService _service;
        
        /// <summary>
        /// Initializes a new instance of the <see cref="VesselTypeController"/> class.
        /// </summary>
        /// <param name="service">The application service handling vessel type logic.</param>
        public VesselTypeController(VesselTypeService service)
        {
            _service = service;
        }

        /// <summary>
        /// Retrieves all registered vessel types.
        /// </summary>
        /// <returns>A list of all vessel types.</returns>
        [HttpGet]
        [AllowAnonymous] 
        public async Task<ActionResult<IEnumerable<VesselTypeDto>>> GetAll()
        {
            var types = await _service.GetAllAsync();
            
            if (types.Count == 0)
                return NotFound("No Vessel Types have been registered.");
            
            return Ok(types);
        }

        /// <summary>
        /// Retrieves a specific vessel type by its unique identifier.
        /// </summary>
        /// <param name="id">The vessel type identifier (string representation of Name).</param>
        /// <returns>The requested vessel type, or 404 if not found.</returns>
        [HttpGet("{id}")]
        [AllowAnonymous] 
        public async Task<ActionResult<VesselTypeDto>> GetById(string id)
        {
            var vesselType = await _service.GetByIdAsync(new Name(id));
            if (vesselType == null) return NotFound($"Vessel Type with ID '{id}' not found.");
            return Ok(vesselType);
        }
        
        /// <summary>
        /// Retrieves a specific vessel type by its description.
        /// </summary>
        /// <param name="description">The vessel type description.</param>
        /// <returns>The requested vessel type, or 404 if not found.</returns>
        [HttpGet("by-description")]
        [AllowAnonymous]
        public async Task<ActionResult<VesselTypeDto>> GetByDescription(string description)
        {
            if (string.IsNullOrWhiteSpace(description))
                return BadRequest("Description is required.");

            var vesselType = await _service.GetByDescriptionAsync(description);
            return vesselType is null ? NotFound() : Ok(vesselType);
        }

        /// <summary>
        /// Creates a new vessel type.
        /// </summary>
        /// <param name="dto">The data transfer object containing vessel type details.</param>
        /// <returns>The created vessel type with a 201 (Created) response.</returns>
        [HttpPost]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselTypeDto>> Create(CreatingVesselTypeDto dto)
        {
            try
            {
                var vesselType = await _service.AddAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = vesselType.Id }, vesselType);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// Updates an existing vessel type’s information.
        /// </summary>
        /// <param name="id">The vessel type identifier from the URL.</param>
        /// <param name="dto">The updated vessel type data.</param>
        /// <returns>The updated vessel type, or an appropriate error response.</returns>
        [HttpPut("{id}")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselTypeDto>> Update(string id, VesselTypeDto dto)
        {
            if (id != dto.Id.ToString())
                return BadRequest("The Vessel Type ID cannot be changed.");

            try
            {
                var updated = await _service.UpdateAsync(dto);
                if (updated == null) return NotFound();
                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// Deletes a vessel type by its identifier.
        /// </summary>
        /// <param name="id">The vessel type identifier (string representation of Name).</param>
        /// <returns>The deleted vessel type, or a 404 if not found.</returns>
        [HttpDelete("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<VesselTypeDto>> Delete(string id)
        {
            try
            {
                // Retrieve the vessel type by ID
                var vesselTypeDto = await _service.GetByIdAsync(new Name(id));
                if (vesselTypeDto == null)
                    return NotFound($"Vessel type with ID '{id}' not found.");

                // Rebuild the composite name (FirstName + LastName)
                var vesselTypeName = vesselTypeDto.Id;

                // Perform deletion
                var deleted = await _service.DeleteAsync(vesselTypeName);

                return Ok(deleted);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }
    }
}