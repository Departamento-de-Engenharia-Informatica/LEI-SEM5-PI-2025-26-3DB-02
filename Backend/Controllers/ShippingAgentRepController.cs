
    using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ShippingAgent.Services;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.Nested;
using APBA_PortManagementAPI.Domain.ValueObjects;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Controllers
{
    /// <summary>
    /// API controller for managing Shipping Agent Representatives.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class ShippingAgentRepController : ControllerBase
    {
        private readonly ShippingAgentRepService _service;

        public ShippingAgentRepController(ShippingAgentRepService service)
        {
            _service = service;
        }

        /// <summary>
        /// GET: api/ShippingAgentRep
        /// Retrieves all representatives.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ShippingAgentRepDto>>> GetAll()
        {
            var reps = await _service.GetAllAsync();
            if (!reps.Any())
                return NotFound("No shipping agent representatives registered.");
            return Ok(reps);
        }

        /// <summary>
        /// GET: api/ShippingAgentRep/{citizenId}
        /// Retrieves a representative by CitizenId.
        /// </summary>
        [HttpGet("{citizenId}")]
        public async Task<ActionResult<ShippingAgentRepDto>> GetById(string citizenId)
        {
            var rep = await _service.GetByIdAsync(new CitizenId(citizenId));
            if (rep == null)
                return NotFound($"Representative with CitizenId '{citizenId}' not found.");
            return Ok(rep);
        }

        /// <summary>
        /// GET: api/ShippingAgentRep/by-org/{orgId}
        /// Retrieves all representatives belonging to a specific organization.
        /// </summary>
        [HttpGet("by-org/{orgId}")]
        public async Task<ActionResult<IEnumerable<ShippingAgentRepDto>>> GetByOrg(string orgId)
        {
            var reps = await _service.GetByOrgAsync(new TaxNumber(orgId));
            if (!reps.Any())
                return NotFound($"No representatives found for organization '{orgId}'.");
            return Ok(reps);
        }

        /// <summary>
        /// GET: api/ShippingAgentRep/by-name/{name}
        /// Retrieves representatives by name (partial match).
        /// </summary>
        [HttpGet("by-name/{name}")]
        public async Task<ActionResult<IEnumerable<ShippingAgentRepDto>>> GetByName(string name)
        {
            var reps = await _service.GetByNameAsync(name);
            if (!reps.Any())
                return NotFound($"No representatives found with name containing '{name}'.");
            return Ok(reps);
        }

        /// <summary>
        /// POST: api/ShippingAgentRep
        /// Creates a new representative.
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<ShippingAgentRepDto>> Create(CreateShippingAgentRepDto dto)
        {
            try
            {
                var created = await _service.AddAsync(dto);
                return CreatedAtAction(nameof(GetById), new { citizenId = created.CitizenId }, created);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// PUT: api/ShippingAgentRep/{citizenId}
        /// Updates an existing representative.
        /// </summary>
        [HttpPut("{citizenId}")]
        public async Task<ActionResult<ShippingAgentRepDto>> Update(string citizenId, [FromBody] ShippingAgentRepDto dto)
        {
            if (citizenId != dto.CitizenId.ToString())
                return BadRequest("CitizenId cannot be changed.");

            try
            {
                var updated = await _service.UpdateAsync(dto);
                if (updated == null)
                    return NotFound($"Representative with CitizenId '{citizenId}' not found.");
                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// DELETE: api/ShippingAgentRep/{citizenId}
        /// Deletes a representative by CitizenId.
        /// </summary>
        [HttpDelete("{citizenId}")]
        public async Task<ActionResult<ShippingAgentRepDto>> Delete(string citizenId)
        {
            try
            {
                var deleted = await _service.DeleteAsync(new CitizenId(citizenId));
                if (deleted == null)
                    return NotFound($"Representative with CitizenId '{citizenId}' not found.");
                return Ok(deleted);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }
    }
}

