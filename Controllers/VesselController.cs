using Microsoft.AspNetCore.Mvc;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Services;
using System.Linq;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace APBA_PortManagementAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class VesselController : ControllerBase
    {
        private readonly VesselService _vesselService;

        public VesselController(VesselService vesselService)
        {
            _vesselService = vesselService;
        }

        [HttpPost]
        public async Task<IActionResult> AddVessel([FromBody] CreatingVesselDto request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            // Validate IMO
            if (request.Imo <= 0)
                return BadRequest("IMO number must be a positive integer.");

            // Build VesselDimension using the factory
            var dimension = VesselDimension.Create(
                request.VesselType.Length,
                request.VesselType.Width,
                request.VesselType.Height
            );

            // Build VesselType DTO
            var vesselTypeDto = new CreatingVesselTypeDto(
                request.VesselType.FirstName,
                request.VesselType.LastName,
                request.VesselType.Description,
                request.VesselType.Length,
                request.VesselType.Width,
                request.VesselType.Height,
                request.VesselType.MaxCapacity
            );

            // Call service to create vessel
            var vessel = await _vesselService.CreateVesselAsync(
                new IMO(request.Imo),
                new Name(request.FirstName,request.LastName),
                request.Description,
                vesselTypeDto
            );

            // Map to DTO for response
            var vesselDto = new VesselDto(
                vessel.Id,
                vessel.Name,
                vessel.Description,
                vessel.VesselType
            );

            return CreatedAtAction(nameof(GetVessel), new { imoCode = vessel.Id }, vesselDto);
        }

        [HttpGet("{imoCode}")]
        public async Task<IActionResult> GetVessel(int imoCode)
        {
            var imo = new IMO(imoCode);
            var vessel = await _vesselService.GetVesselByIdAsync(imo);

            if (vessel == null)
                return NotFound();

            var vesselDto = new VesselDto(
                vessel.Id,
                vessel.Name,
                vessel.Description,
                vessel.VesselType
            );

            return Ok(vesselDto);
        }

        [HttpGet]
        public async Task<IActionResult> GetAllVessels()
        {
            var vessels = await _vesselService.GetAllVesselsAsync();

            var dtoList = vessels.Select(v => new VesselDto(
                v.Id,
                v.Name,
                v.Description,
                v.VesselType
            )).ToList();

            return Ok(dtoList);
        }
    }
}
