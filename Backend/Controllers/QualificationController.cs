using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.CodeAnalysis.Operations;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// API controller for managing qualifications (skills) used by staff and resources.
    /// </summary>
    /// <remarks>
    /// Provides endpoints to list, get, create and update qualifications.
    /// A qualification must exist before it can be assigned to staff or resources.
    /// </remarks>
    [ApiController]
    [Route("api/[controller]")]
    public class QualificationController : ControllerBase
    {
        
        private readonly QualificationService _service;
        
        /// <summary>
        /// Injects the qualification application service.
        /// </summary>
        public QualificationController(QualificationService service)
        {
            _service = service;
        }
        
        /// <summary>
        /// GET: api/Qualification
        /// Retrieves all qualifications.
        /// </summary>
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<QualificationDto>>> GetAll()
        {
            var items = await _service.GetAllAsync();
            return Ok(items);
        }
        
        /// <summary>
        /// GET: api/Qualification/{id}
        /// Retrieves a qualification by its ID.
        /// </summary>
        /// <param name="id">Qualification ID (string).</param>
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<QualificationDto>> GetById(string id)
        {
            var item = await _service.GetByIdAsync(new StringId<Qualification>(id));
            if (item is null)
                return NotFound($"Qualification with ID '{id}' not found.");

            return Ok(item);
        }
        
        /// <summary>
        /// Retrieves a specific qualification by its description.
        /// </summary>
        /// <param name="description">The qualification description.</param>
        /// <returns>The requested qualification, or 404 if not found.</returns>
        [HttpGet("by-description")]
        [AllowAnonymous]
        public async Task<ActionResult<QualificationDto>> GetByDescription(string description)
        {
            if (string.IsNullOrWhiteSpace(description))
                return BadRequest("Description is required.");

            var qualification = await _service.GetByDescriptionAsync(description);
            return qualification is null ? NotFound() : Ok(qualification);
        }
        
        /// <summary>
        /// POST: api/Qualification
        /// Creates a new qualification.
        /// </summary>
        /// <param name="dto">DTO containing the qualification description.</param>
        [HttpPost]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<QualificationDto>> Create([FromBody] CreatingQualificationDto dto)
        {
            if (dto is null) return BadRequest("Body is required.");

            try
            {
                var created = await _service.AddAsync(dto);
                // Location header to the GET by id
                return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { ex.Message });
            }    
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }
        
        /// <summary>
        /// PUT: api/Qualification/{id}
        /// Updates the description of an existing qualification.
        /// </summary>
        /// <param name="id">Qualification ID to update.</param>
        /// <param name="dto">DTO with the new description (ID must match the URL).</param>
        [HttpPut("{id}")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<QualificationDto>> Update(string id, [FromBody] QualificationDto dto)
        {
            if (dto is null) return BadRequest("Body is required.");
            if (!string.Equals(id, dto.Id, StringComparison.Ordinal))
                return BadRequest("ID in URL does not match DTO ID.");

            try
            {
                var updated = await _service.UpdateAsync(dto);
                if (updated is null)
                    return NotFound($"Qualification with ID '{id}' not found.");

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { ex.Message });
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }
        
        
        /// <summary>
        /// DELETE: api/Qualification/{id}
        /// Deletes a qualification only if it is not referenced by any staff member or resource.
        /// Intended primarily for development/testing cleanup.
        /// </summary>
        [HttpDelete("{id}")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<QualificationDto>> Delete(string id)
        {
            try
            {
                var deleted = await _service.DeleteIfUnusedAsync(new StringId<Qualification>(id));
                if (deleted is null)
                    return NotFound($"Qualification with ID '{id}' not found.");

                return Ok(deleted);
            }
            catch (InvalidOperationException ex)
            {
        
                return BadRequest(new { ex.Message });
            }
        
        }
    }

}