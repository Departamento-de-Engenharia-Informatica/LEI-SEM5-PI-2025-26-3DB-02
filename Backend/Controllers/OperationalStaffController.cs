using System.ComponentModel.DataAnnotations;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// API controller for managing operational staff (US 2.2.11).
    /// </summary>
    /// <remarks>
    /// Exposes endpoints to create, read, update contact & availability (via PATCH), activate/deactivate,
    /// manage qualifications and shifts, and search/filter staff.
    /// </remarks>
    [ApiController]
    [Route("api/[controller]")]
    public sealed class OperationalStaffController : ControllerBase
    {
        
        private readonly OperationalStaffService _service;

        public OperationalStaffController(OperationalStaffService service)
        {
            _service = service;
        }

        // ----------------------- DTOs de Request (API) -----------------------

        public sealed class CreateStaffRequest
        {
            [Required] public string Id { get; set; } = default!;
            [Required] public string FirstName { get; set; } = default!;
            [Required] public string LastName { get; set; } = default!;
            [Required, EmailAddress] public string Email { get; set; } = default!;
            [Required] public string PhoneNumber { get; set; } = default!;
            [Required] public AvailabilityType Availability { get; set; }
            public List<string>? QualificationIds { get; set; }
        }

        public sealed class PatchContactRequest
        {
            [EmailAddress] public string? Email { get; set; }
            public string? PhoneNumber { get; set; }
        }

        public sealed class UpdateAvailabilityRequest
        {
            [Required] public AvailabilityType Availability { get; set; }
            public UnavailabilityWindowRequest? Window { get; set; }
        }

        public sealed class UnavailabilityWindowRequest
        {
            [Required] public DateTime Start { get; set; }
            [Required] public DateTime End { get; set; }
            public string? Reason { get; set; }
            [Required] public UnavailabilityKind Kind { get; set; }
        }

        public sealed class AddShiftRequest
        {
            [Required] public DateTime Start { get; set; }
            [Required] public DateTime End { get; set; }
            public DateTime? Until { get; set; }
            public Recurrence Recurrence { get; set; } = Recurrence.None;
        }

        public sealed class RemoveShiftRequest
        {
            [Required] public DateTime Start { get; set; }
            [Required] public DateTime End { get; set; }
            public DateTime? Until { get; set; }
            public Recurrence Recurrence { get; set; } = Recurrence.None;
        }

        // ----------------------- Endpoints -----------------------

        /// <summary>GET: api/OperationalStaff — returns all staff.</summary>
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<OperationalStaffDto>>> GetAll()
        {
            var list = await _service.GetAllAsync();
            return Ok(list);
        }

        /// <summary>GET: api/OperationalStaff/{id} — returns staff by mecanographic number.</summary>
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<OperationalStaffDto>> GetById(string id)
        {
            var dto = await _service.GetByIdAsync(new MecanographicNumber(id));
            if (dto is null) return NotFound($"Staff '{id}' not found.");
            return Ok(dto);
        }

        /// <summary>GET: api/OperationalStaff/search — search/filter by name, active, qualificationId.</summary>
        [HttpGet("search")]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<OperationalStaffDto>>> Search(
            [FromQuery] string? name = null,
            [FromQuery] bool? active = null,
            [FromQuery] string? qualificationId = null)
        {
            var list = await _service.SearchAsync(name, active, qualificationId);
            return Ok(list);
        }

        /// <summary>POST: api/OperationalStaff — create new staff member.</summary>
        [HttpPost]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> Create([FromBody] CreateStaffRequest req)
        {
            try
            {
                var dto = new CreatingOperationalStaffDto(
                    new MecanographicNumber(req.Id),
                    new Name(req.FirstName, req.LastName),
                    Email.Create(req.Email),
                    PhoneNumber.Create(req.PhoneNumber),
                    req.Availability,
                    req.QualificationIds
                );

                var created = await _service.AddAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = created.Id.AsString() }, created);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>PATCH: api/OperationalStaff/{id}/contact — update partial of email/phoneNumber.</summary>
        [HttpPatch("{id}/contact")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> UpdateContact(string id, [FromBody] PatchContactRequest req)
        {
            try
            {
                var hasEmail = !string.IsNullOrWhiteSpace(req.Email);
                var hasPhone = !string.IsNullOrWhiteSpace(req.PhoneNumber);
                if (!hasEmail && !hasPhone)
                    return BadRequest("Fornece pelo menos um dos campos: email ou phoneNumber.");

                Email? email = hasEmail ? Email.Create(req.Email!) : null;
                PhoneNumber? phone = hasPhone ? PhoneNumber.Create(req.PhoneNumber!) : null;

                var updated = await _service.UpdateContactChannelsAsync(new MecanographicNumber(id), email, phone);
                if (updated is null) return NotFound($"Staff '{id}' not found.");
                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>PATCH: api/OperationalStaff/{id}/availability — update availability (+ optional window).</summary>
        [HttpPatch("{id}/availability")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> UpdateAvailability(string id, [FromBody] UpdateAvailabilityRequest req)
        {
            try
            {
                UnavailabilityWindow? window = null;
                if (req.Window is not null)
                {
                    window = new UnavailabilityWindow(
                        req.Window.Start,
                        req.Window.End,
                        req.Window.Reason ?? string.Empty,
                        req.Window.Kind
                    );
                }

                var updated = await _service.UpdateAvailabilityAsync(
                    new MecanographicNumber(id),
                    req.Availability,
                    window);

                if (updated is null) return NotFound($"Staff '{id}' not found.");
                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>POST: api/OperationalStaff/{id}/deactivate — soft-deactivate staff.</summary>
        [HttpPost("{id}/deactivate")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> Deactivate(string id)
        {
            var updated = await _service.DeactivateAsync(new MecanographicNumber(id));
            if (updated is null) return NotFound($"Staff '{id}' not found.");
            return Ok(updated);
        }

        /// <summary>POST: api/OperationalStaff/{id}/activate — reactivate staff.</summary>
        [HttpPost("{id}/activate")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> Activate(string id)
        {
            var updated = await _service.ActivateAsync(new MecanographicNumber(id));
            if (updated is null) return NotFound($"Staff '{id}' not found.");
            return Ok(updated);
        }

        /// <summary>POST: api/OperationalStaff/{id}/qualifications/{qualificationId} — assign qualification.</summary>
        [HttpPost("{id}/qualifications/{qualificationId}")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> AddQualification(string id, string qualificationId)
        {
            try
            {
                var updated = await _service.AddQualificationAsync(new MecanographicNumber(id), qualificationId);
                if (updated is null) return NotFound($"Staff '{id}' not found.");
                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>DELETE: api/OperationalStaff/{id}/qualifications/{qualificationId} — unassign qualification.</summary>
        [HttpDelete("{id}/qualifications/{qualificationId}")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> RemoveQualification(string id, string qualificationId)
        {
            var updated = await _service.RemoveQualificationAsync(new MecanographicNumber(id), qualificationId);
            if (updated is null) return NotFound($"Staff '{id}' not found.");
            return Ok(updated);
        }

        /// <summary>POST: api/OperationalStaff/{id}/shifts — add shift.</summary>
        [HttpPost("{id}/shifts")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> AddShift(string id, [FromBody] AddShiftRequest req)
        {
            try
            {
                var shift = new Shift(req.Start, req.End, req.Recurrence, req.Until);
                var updated = await _service.AddShiftAsync(new MecanographicNumber(id), shift);
                if (updated is null) return NotFound($"Staff '{id}' not found.");
                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>DELETE: api/OperationalStaff/{id}/shifts — remove shift by value (start/end/until/recurrence).</summary>
        [HttpDelete("{id}/shifts")]
        [Authorize(Roles = nameof(Role.LogisticsOperator) + "," + nameof(Role.Administrator))]
        public async Task<ActionResult<OperationalStaffDto>> RemoveShift(string id, [FromBody] RemoveShiftRequest req)
        {
            try
            {
                var updated = await _service.RemoveShiftAsync(
                    new MecanographicNumber(id),
                    req.Start,
                    req.End,
                    req.Until,
                    req.Recurrence);

                if (updated is null) return NotFound($"Staff '{id}' not found.");
                return Ok(updated);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }
    }

}