using APBA_PortManagementAPI.Domain.Authentication;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Domain.VesselVisits.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Controllers
{
    /// <summary>
    /// API controller for managing vessel visits to the port.
    /// </summary>
    /// <remarks>
    /// Provides CRUD and workflow endpoints for vessel visits:
    /// create, retrieve, submit, approve, reject, and cancel.
    /// </remarks>
    [ApiController]
    [Route("api/[controller]")]
    public class VesselVisitController : ControllerBase
    {
        private readonly VesselVisitService _service;

        /// <summary>
        /// Constructor — injects the <see cref="VesselVisitService"/>.
        /// </summary>
        /// <param name="service">Domain service handling vessel visit operations.</param>
        public VesselVisitController(VesselVisitService service)
        {
            _service = service;
        }

        // -------------------- Basic CRUD --------------------

        /// <summary>
        /// GET: api/VesselVisit  
        /// Retrieves all vessel visits.
        /// </summary>
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<VesselVisitDto>>> GetAll()
        {
            var visits = await _service.GetAllAsync();
            
            if (visits.Count == 0)
                return NotFound("No Vessel Visits have been registered.");
            
            return Ok(visits);
        }

        /// <summary>
        /// GET: api/VesselVisit/{id}  
        /// Retrieves a specific vessel visit by ID.
        /// </summary>
        /// <param name="id">The vessel visit identifier as string.</param>
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult<VesselVisitDto>> GetById(string id)
        {
            var visit = await _service.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit == null)
                return NotFound($"Vessel visit with ID '{id}' not found.");

            return Ok(visit);
        }

        /// <summary>
        /// POST: api/VesselVisit  
        /// Creates a new vessel visit.
        /// </summary>
        /// <param name="dto">DTO containing vessel visit creation data.</param>
        [HttpPost]
        // [Authorize(Roles = nameof(Role.ShippingAgentRepresentative))]
        public async Task<ActionResult<VesselVisitDto>> Create(CreatingVesselVisitDto dto)
        {
            try
            {
                var created = await _service.AddAsync(dto);
                return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// DELETE: api/VesselVisit/{id}  
        /// Deletes a vessel visit by its ID.
        /// </summary>
        /// <param name="id">The vessel visit ID to delete.</param>
        [HttpDelete("{id}")]
        [AllowAnonymous]
        public async Task<ActionResult> Delete(string id)
        {
            try
            {
                var deleted = await _service.DeleteAsync(id);
                if (deleted == null)
                    return NotFound($"Vessel visit with ID '{id}' not found.");

                return Ok(deleted);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        // -------------------- Workflow Endpoints --------------------

        /// <summary>
        /// PUT: api/VesselVisit/{id}/submit  
        /// Submits a vessel visit for approval.
        /// </summary>
        /// <param name="id">The vessel visit ID to submit.</param>
        [HttpPut("{id}/submit")]
        // [Authorize(Roles = nameof(Role.ShippingAgentRepresentative))]
        public async Task<ActionResult<VesselVisitDto>> Submit(string id)
        {
            try
            {
                var result = await _service.SubmitAsync(id);
                if (result == null)
                    return NotFound($"Vessel visit with ID '{id}' not found.");

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// PUT: api/VesselVisit/{id}/approve/{dockId}  
        /// Approves a vessel visit and assigns a dock.
        /// </summary>
        /// <param name="id">The vessel visit ID.</param>
        /// <param name="dockId">The dock ID assigned to the visit.</param>
        [HttpPut("{id}/approve/{dockId}")]
        public async Task<ActionResult<VesselVisitDto>> Approve(string id, string dockId)
        {
            try
            {
                var result = await _service.ApproveAsync(id, dockId);
                if (result == null)
                    return NotFound($"Vessel visit with ID '{id}' not found.");

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// PUT: api/VesselVisit/{id}/reject  
        /// Rejects a vessel visit with a justification.
        /// </summary>
        /// <param name="id">The vessel visit ID.</param>
        /// <param name="justification">Text explaining the rejection reason.</param>
        [HttpPut("{id}/reject")]
        public async Task<ActionResult<VesselVisitDto>> Reject(string id, [FromBody] string justification)
        {
            try
            {
                var result = await _service.RejectAsync(id, justification);
                if (result == null)
                    return NotFound($"Vessel visit with ID '{id}' not found.");

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }

        /// <summary>
        /// PUT: api/VesselVisit/{id}/cancel  
        /// Cancels a vessel visit (optionally specifying a reason).
        /// </summary>
        /// <param name="id">The vessel visit ID.</param>
        /// <param name="reason">Optional reason for cancellation.</param>
        [HttpPut("{id}/cancel")]
        public async Task<ActionResult<VesselVisitDto>> Cancel(string id, [FromBody] string? reason)
        {
            try
            {
                var result = await _service.CancelAsync(id, reason);
                if (result == null)
                    return NotFound($"Vessel visit with ID '{id}' not found.");

                return Ok(result);
            }
            catch (Exception ex)
            {
                return BadRequest(new { ex.Message });
            }
        }
        
        /// <summary>
        /// PUT: api/VesselVisit/{id}
        /// Partially updates a Vessel Visit while it is IN_PROGRESS (Id/Status are never changed).
        /// </summary>
        /// <param name="id">The vessel visit Id.</param>
        /// <param name="dto">Partial update payload.</param>
        [HttpPut("{id}")]
        public async Task<ActionResult<VesselVisitDto>> EditInProgress(string id, [FromBody] UpdatingVesselVisitDto dto)
        {
            if (dto is null)
                return BadRequest("Body is required.");

            // Se nenhum campo atualizável foi enviado, recusar
            var noFields =
                dto.EtaUtc is null &&
                dto.EtdUtc is null &&
                dto.CrewInfo is null &&
                (dto.Manifests is null || dto.Manifests.Count == 0);

            if (noFields)
                return BadRequest("Provide at least one updatable field (etaUtc, etdUtc, crewInfo, manifests).");

            try
            {
                var updated = await _service.EditInProgressAsync(id, dto);
                if (updated is null)
                    return NotFound($"Vessel visit with ID '{id}' not found.");

                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                // p.ex. state != InProgress → 409
                return Conflict(ex.Message);
            }
        }


    }
}