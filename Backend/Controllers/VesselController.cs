using System.Text.Json;
using APBA_PortManagementAPI.Domain.Authentication;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ShippingAgent.DTO;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;

namespace APBA_PortManagementAPI.Controllers
{
    /// <summary>
    /// API controller responsible for managing vessels.
    /// Provides endpoints for creating, retrieving, and updating vessel records.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class VesselController : ControllerBase
    {
        private readonly VesselService _service;
        private readonly VesselTypeService _vesselTypeService;

        public VesselController(VesselService service, VesselTypeService vesselTypeService)
        {
            _service = service;
            _vesselTypeService = vesselTypeService;
        }

        // ------------------ Queries ------------------

        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<VesselDto>>> GetAll()
        {
            var vessels = await _service.GetAllAsync();
            if (vessels.Count == 0)
                return NotFound("No vessels have been registered.");
            return Ok(vessels);
        }

        [HttpGet("{imoCode}")]
        [AllowAnonymous]
        public async Task<ActionResult<VesselDto>> GetById(int imoCode)
        {
            var vessel = await _service.GetByIdAsync(new Imo(imoCode));
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }

        [HttpGet("name/{name}")]
        [AllowAnonymous]
        public async Task<ActionResult<VesselDto>> GetByName(string name)
        {
            var vessel = await _service.GetByNameAsync(new Name(name));
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }

        [HttpGet("operator/{operatorName}")]
        [AllowAnonymous]
        public async Task<ActionResult<VesselDto>> GetByOperator(string operatorName)
        {
            var vessel = await _service.GetByOperatorAsync(new Name(operatorName));
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }

        [HttpGet("vesselType/{typeId}")]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<VesselDto>>> GetByVesselType(Name typeId)
        {
            var type = await _vesselTypeService.GetByIdAsync(typeId);
            if (type == null) return NotFound($"VesselType '{typeId}' not found.");

            var vessels = await _service.GetByVesselTypeAsync(type.Id);
            if (vessels.Count == 0) return NotFound("No vessels found for the given type.");
            return Ok(vessels);
        }
        
        /// <summary>
        /// Retrieves the owner (ShippingAgentOrg) of a specific vessel by IMO code.
        /// </summary>
        [HttpGet("{imoCode}/owner")]
        [AllowAnonymous]
        public async Task<ActionResult<ShippingAgentOrg>> GetOwner(int imoCode)
        {
            var vessel = await _service.GetByIdAsync(new Imo(imoCode));
            if (vessel == null) return NotFound();
            
            
            return Ok(vessel.OwnerId);
        }

        // ------------------ Commands ------------------

        [HttpPost]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselDto>> Create(CreatingVesselDto dto)
        {
            try
            {
                var vessel = await _service.AddAsync(dto);
                return CreatedAtAction(nameof(GetById), new { imoCode = vessel.Id }, vessel);
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }
        

        [HttpPut("{imoCode}")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselDto>> Update(int imoCode, VesselDto dto)
        {
            if (imoCode != dto.Id.Number)
                return BadRequest("IMO in URL does not match DTO IMO.");

            try
            {
                var vessel = await _service.UpdateAsync(dto);
                if (vessel == null) return NotFound();
                return Ok(vessel);
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }

        [HttpPatch("{imoCode}/priority")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselDto>> UpdatePriority(int imoCode, [FromBody] VesselPriority newPriority)
        {
            var vessel = await _service.UpdatePriorityAsync(new Imo(imoCode), newPriority);
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }

        [HttpPatch("{imoCode}/operator")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselDto>> UpdateOperator(int imoCode, [FromBody] Name newOperator)
        {
            var vessel = await _service.UpdateOperatorAsync(new Imo(imoCode), newOperator);
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }

        [HttpPatch("{imoCode}/vesselType")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselDto>> UpdateVesselType(int imoCode, [FromBody] VesselType newType)
        {
            var vessel = await _service.UpdateVesselTypeAsync(new Imo(imoCode), newType);
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }

        [HttpPatch("{imoCode}/name")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselDto>> UpdateName(int imoCode, [FromBody] Name newName)
        {
            var vessel = await _service.UpdateNameAsync(new Imo(imoCode), newName);
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }
        
        /// <summary>
        /// Updates the owner (ShippingAgentOrg) of a specific vessel.
        /// </summary>
        [HttpPatch("{imoCode}/owner")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselDto>> UpdateOwner(int imoCode, [FromBody] string newOwner)
        {
            if (newOwner == null) return BadRequest("New owner cannot be null.");

            var vessel = await _service.UpdateOwnerAsync(new Imo(imoCode), newOwner);
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }

        [HttpDelete("{imoCode}")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer))]
        public async Task<ActionResult<VesselDto>> Delete(int imoCode)
        {
            var vessel = await _service.DeleteAsync(new Imo(imoCode));
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }
    }
}
