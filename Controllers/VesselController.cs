using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Controllers
{
    /// <summary>
    /// API controller responsible for managing vessels.
    /// Provides endpoints for creating, retrieving, and updating vessel records.
    /// </summary>
    /// <remarks>
    /// Vessels are identified by their IMO code, a unique seven-digit number.
    /// This controller allows clients to perform CRUD operations on vessel entities.
    /// </remarks>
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


        [HttpGet]
        public async Task<ActionResult<IEnumerable<VesselDto>>> GetAll()
        {
            return await _service.GetAllAsync();
        }

        [HttpGet("{imoCode}")]
        public async Task<ActionResult<VesselDto>> GetById(int imoCode)
        {
            var vessel = await _service.GetByIdAsync(new Imo(imoCode));
            if (vessel == null) return NotFound();
            return Ok(vessel);
        }

        [HttpPost]
        public async Task<ActionResult<VesselDto>> Create(CreatingVesselDto dto)
        {
            try
            {
                // Fetch the existing vessel type by Id
                var vesselType = await _vesselTypeService.GetByIdAsync(dto.Name);
                if (vesselType == null)
                    return BadRequest(new { Message = "Invalid VesselTypeId" });

                // Create the vessel with the selected type
                var vessel = await _service.AddAsync(dto);

                return CreatedAtAction(nameof(GetById), new { imoCode = vessel.Imo }, vessel);
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }

        
        [HttpPut("{imoCode}")]
        public async Task<ActionResult<VesselDto>> Update(int imoCode, VesselDto dto)
        {
            if (imoCode.ToString("D7") != dto.Imo.ToString())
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
    }
}