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
    /// API controller for managing Shipping Agent Organizations.
    /// </summary>
    /// <remarks>
    /// Provides CRUD endpoints for shipping agent organizations, including address,
    /// owned vessels, and agent representatives.
    /// </remarks>
    [ApiController]
    [Route("api/[controller]")]
    public class ShippingAgentOrgController : ControllerBase
    {
        private readonly ShippingAgentOrgService _service;

        public ShippingAgentOrgController(ShippingAgentOrgService service)
        {
            _service = service;
        }

        /// <summary>
        /// GET: api/ShippingAgentOrg
        /// Retrieves all shipping agent organizations.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ShippingAgentOrgDto>>> GetAll()
        {
            var orgs = await _service.GetAllAsync();
            if (orgs.Count == 0)
                return NotFound("No shipping agent organizations registered.");
            return Ok(orgs);
        }

        /// <summary>
        /// GET: api/ShippingAgentOrg/{taxNumber}
        /// Retrieves a specific organization by TaxNumber.
        /// </summary>
        [HttpGet("{taxNumber}")]
        public async Task<ActionResult<ShippingAgentOrgDto>> GetById(string taxNumber)
        {
            var org = await _service.GetByIdAsync(new TaxNumber(taxNumber));
            if (org == null)
                return NotFound($"Shipping agent organization with TaxNumber '{taxNumber}' not found.");
            return Ok(org);
        }

        /// <summary>
        /// POST: api/ShippingAgentOrg
        /// Creates a new shipping agent organization.
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<ShippingAgentOrgDto>> Create([FromBody] CreateShippingAgentOrgWithRepDto dto)
        {
            try
            {
                var created = await _service.AddAsync(dto.Org, dto.Rep);
                return CreatedAtAction(nameof(GetById), new { taxNumber = created.TaxNumber }, created);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }


        /// <summary>
        /// PUT: api/ShippingAgentOrg/{taxNumber}
        /// Updates an existing organization.
        /// </summary>
        [HttpPut("{taxNumber}")]
        public async Task<ActionResult<ShippingAgentOrgDto>> Update(string taxNumber, [FromBody] ShippingAgentOrgDto dto)
        {
            if (taxNumber != dto.TaxNumber.ToString())
                return BadRequest("The TaxNumber cannot be changed.");

            try
            {
                var updated = await _service.UpdateAsync(dto);
                if (updated == null)
                    return NotFound($"Shipping agent organization with TaxNumber '{taxNumber}' not found.");

                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// DELETE: api/ShippingAgentOrg/{taxNumber}
        /// Deletes an organization by TaxNumber.
        /// </summary>
        [HttpDelete("{taxNumber}")]
        public async Task<ActionResult<ShippingAgentOrgDto>> Delete(string taxNumber)
        {
            try
            {
                var deleted = await _service.DeleteAsync(new TaxNumber(taxNumber));
                if (deleted == null)
                    return NotFound($"Shipping agent organization with TaxNumber '{taxNumber}' not found.");

                return Ok(deleted);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// GET: api/ShippingAgentOrg/by-name/{name}
        /// Retrieves all organizations whose name contains the specified value.
        /// </summary>
        [HttpGet("by-name/{name}")]
        public async Task<ActionResult<IEnumerable<ShippingAgentOrgDto>>> GetByName(string name)
        {
            var orgs = (await _service.GetAllAsync())
                       .Where(o => o.Name.AsString().Contains(name, StringComparison.OrdinalIgnoreCase))
                       .ToList();

            if (orgs.Count == 0)
                return NotFound($"No organizations found with name containing '{name}'.");
            return Ok(orgs);
        }
    }
}
