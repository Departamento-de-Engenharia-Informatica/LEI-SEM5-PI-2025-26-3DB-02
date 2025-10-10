using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class VesselTypeController : ControllerBase
    {
        private readonly VesselTypeService _service;

        public VesselTypeController(VesselTypeService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<VesselTypeDto>>> GetAll()
        {
            var types = await _service.GetAllAsync();
            return Ok(types);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<VesselTypeDto>> GetById(string id)
        {
            var vesselType = await _service.GetByIdAsync(new Name(id));
            if (vesselType == null) return NotFound();
            return Ok(vesselType);
        }

        [HttpPost]
        public async Task<ActionResult<VesselTypeDto>> Create(CreatingVesselTypeDto dto)
        {
            try
            {
                var vesselType = await _service.AddAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = vesselType.Id.ToString() }, vesselType);
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<ActionResult<VesselTypeDto>> Update(string id, VesselTypeDto dto)
        {
            if (id != dto.Id)
                return BadRequest("ID in URL does not match DTO ID.");

            try
            {
                var updated = await _service.UpdateAsync(dto);
                if (updated == null) return NotFound();
                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }
    }
}