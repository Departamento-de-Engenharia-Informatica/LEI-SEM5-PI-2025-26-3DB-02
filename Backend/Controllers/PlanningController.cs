using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Planning.DTOs;
using APBA_PortManagementAPI.Backend.Planning.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// Public API controller for Planning &amp; Scheduling (US 3.4.2).
    /// Provides an endpoint to compute the daily schedule for vessel
    /// loading/unloading operations, without persisting results.
    /// </summary>
    [ApiController]
    [Route("api/planning/schedule")]
    public sealed class PlanningController : ControllerBase
    {
        private readonly ISchedulingService _scheduling;

        /// <summary>
        /// Creates a new <see cref="PlanningController"/> with the injected scheduling service.
        /// </summary>
        /// <param name="scheduling">Application service responsible for computing the daily plan.</param>
        public PlanningController(ISchedulingService scheduling)
        {
            _scheduling = scheduling;
        }

        /// <summary>
        /// Triggers the computation of the daily schedule for the requested date.
        /// The module fetches vessel visits and resource availability from existing
        /// back-end APIs, runs the scheduling algorithm, and returns the result as JSON.
        /// </summary>
        /// <param name="request">
        /// Request DTO containing the target <see cref="ScheduleDailyRequestDto.Date"/>.
        /// </param>
        /// <returns>
        /// A <see cref="DailyPlanDto"/> with summary and assignments.
        /// </returns>
        /// <remarks>
        /// Notes:
        /// - No data is persisted; results are recomputed on demand.
        /// </remarks>
        [HttpPost("daily")]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDaily([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            var result = await _scheduling.ComputeDailyAsync(request.Date);
            return Ok(result);
        }

    }
}
