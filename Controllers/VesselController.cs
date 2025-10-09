using Microsoft.AspNetCore.Mvc;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Controllers
{
    /// <summary>
    /// Controller for managing vessels.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class VesselController : ControllerBase
    {
        private readonly VesselService _vesselService;

        /// <summary>
        /// Initializes a new instance of <see cref="VesselController"/>.
        /// </summary>
        /// <param name="vesselService">The service handling vessel operations.</param>
        public VesselController(VesselService vesselService)
        {
            _vesselService = vesselService;
        }

        /// <summary>
        /// Creates a new vessel.
        /// </summary>
        /// <param name="request">The vessel data.</param>
        /// <returns>The created vessel.</returns>
        [HttpPost]
        public async Task<IActionResult> AddVessel([FromBody] CreatingVesselDto request)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            if (request.Imo <= 0)
                return BadRequest("IMO number must be a positive integer.");

            var vesselTypeDto = new CreatingVesselTypeDto(
                request.VesselType.FirstName,
                request.VesselType.LastName,
                request.VesselType.Description,
                request.VesselType.Length,
                request.VesselType.Width,
                request.VesselType.Height,
                request.VesselType.MaxCapacity
            );

            var vessel = await _vesselService.CreateVesselAsync(
                new Imo(request.Imo),
                new Name(request.FirstName, request.LastName),
                request.Description,
                vesselTypeDto
            );

            var vesselDto = new VesselDto(
                vessel.Id,
                vessel.Name,
                vessel.Description,
                vessel.VesselType
            );

            return CreatedAtAction(nameof(GetVessel), new { imoCode = vessel.Id }, vesselDto);
        }

        /// <summary>
        /// Gets a vessel by its IMO code.
        /// </summary>
        /// <param name="imoCode">The IMO code of the vessel.</param>
        /// <returns>The vessel data if found, otherwise 404.</returns>
        [HttpGet("{imoCode}")]
        public async Task<IActionResult> GetVessel(int imoCode)
        {
            var imo = new Imo(imoCode);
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

        /// <summary>
        /// Gets all registered vessels.
        /// </summary>
        /// <returns>A list of all vessels.</returns>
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
