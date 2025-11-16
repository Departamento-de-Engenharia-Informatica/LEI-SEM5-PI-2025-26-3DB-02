using System.Threading.Tasks;
using APBA_PlanningAPI.DTOs;
using APBA_PlanningAPI.Services;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PlanningAPI.Controllers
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
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDaily([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            var result = await _scheduling.ComputeDailyAsync(request.Date);
            return Ok(result);
        }

        /// <summary>
        /// Computes the daily vessel scheduling plan for a given date using 
        /// heuristic algorithms (e.g., ETA, ETD, SPT, MST, or ATC).
        /// </summary>
        /// <remarks>
        /// This endpoint triggers a heuristic-based scheduling algorithm for all
        /// vessel visits scheduled on or after the specified date.  
        /// The heuristic algorithm may vary (e.g., Apparent Tardiness Cost - ATC),
        /// and aims to minimize total waiting and turnaround time.
        /// 
        /// Returns a <see cref="DailyPlanDto"/> object containing:
        /// - the date of the plan
        /// - the ordered sequence of vessels
        /// - their computed start/end times
        /// - the total estimated delay for that day.
        /// </remarks>
        /// <param name="request">
        /// A <see cref="ScheduleDailyRequestDto"/> containing the target date
        /// for which the daily heuristic plan should be computed.
        /// </param>
        /// <returns>
        /// A <see cref="DailyPlanDto"/> with the computed daily schedule if successful,
        /// or <see cref="ValidationProblemDetails"/> if the request is invalid.
        /// </returns>
        /// <response code="200">Returns the computed daily plan.</response>
        /// <response code="400">If the request body is invalid.</response>
        [HttpPost("dailyHeuristics")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDailyHeuristics([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            var result = await _scheduling.ComputeDailyAnotherAlgorithmAsync(request.Date);
            return Ok(result);
        }
    }
}