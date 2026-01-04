using APBA_PlanningAPI.DTOs;
using APBA_PlanningAPI.Services;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PlanningAPI.Controllers
{
    /// <summary>
    /// Public API controller responsible for Planning and Scheduling endpoints.
    /// Constraint: requests are only allowed for today (UTC) or future dates.
    /// </summary>
    [ApiController]
    [Route("api/planning/schedule")]
    public sealed class PlanningController : ControllerBase
    {
        private readonly ISchedulingService _scheduling;

        /// <summary>
        /// Creates a new <see cref="PlanningController"/> with the injected scheduling service.
        /// </summary>
        public PlanningController(ISchedulingService scheduling)
        {
            _scheduling = scheduling;
        }

        /// <summary>
        /// Determines if the provided date is strictly before the current day in UTC.
        /// This is used to prevent scheduling operations for dates that have already passed.
        /// </summary>
        /// <param name="date">The date to be validated.</param>
        /// <returns>True if the date is in the past; otherwise, false.</returns>
        private static bool IsPastDayUtc(DateOnly date)
        {
            // DateOnly.FromDateTime ensures we compare only the date component of UTC Now
            var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
            return date < todayUtc;
        }

        /// <summary>
        /// Generates a standardized validation error response when a past date is requested.
        /// Adds the error to the <see cref="ModelState"/> and returns a 400 Bad Request with details.
        /// </summary>
        /// <param name="date">The invalid past date received in the request.</param>
        /// <returns>An <see cref="ActionResult"/> containing the validation problem details.</returns>
        private ActionResult RejectPastDay(DateOnly date)
        {
            // Adding the error specifically to the "Date" field to help the frontend highlight the correct input
            ModelState.AddModelError(nameof(ScheduleDailyRequestDto.Date),
                $"Date must be today or a future day (UTC). Received: {date:yyyy-MM-dd}.");
    
            // Returns a 400 Status Code with the RFC 7807 problem details format
            return ValidationProblem(ModelState);
        }

        /// <summary>
        /// Triggers the computation of the daily schedule for the requested date.
        /// Client provides only the date, server applies automatic selection policy.
        /// </summary>
        [HttpPost("daily")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDaily([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            if (IsPastDayUtc(request.Date))
                return RejectPastDay(request.Date);

            var result = await _scheduling.ComputeDailyAsync(request);
            return Ok(result);
        }

        /// <summary>
        /// Dedicated heuristic endpoint, unchanged behavior.
        /// Still enforces: today or future dates only.
        /// </summary>
        [HttpPost("dailyHeuristics")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDailyHeuristics([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            if (IsPastDayUtc(request.Date))
                return RejectPastDay(request.Date);

            var result = await _scheduling.ComputeDailyAnotherAlgorithmAsync(request.Date);
            return Ok(result);
        }

        /// <summary>
        /// Dedicated Multiple Resources algorithm endpoint.
        /// Enforces: today or future dates only.
        /// </summary>
        [HttpPost("dailyMultipleResources")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDailyMultipleResources([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            if (IsPastDayUtc(request.Date))
                return RejectPastDay(request.Date);

            var result = await _scheduling.ComputeDailyMultipleResourcesAsync(request.Date);
            return Ok(result);
        }
        
        /// <summary>
        /// Dedicated genetic endpoint, unchanged behavior.
        /// Still enforces: today or future dates only.
        /// </summary>
        [HttpPost("dailyGenetic")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDailyGenetic([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            if (IsPastDayUtc(request.Date))
                return RejectPastDay(request.Date);

            var result = await _scheduling.ComputeDailyGeneticAsync(request.Date);
            return Ok(result);
        }
        
        /// <summary>
        /// Dedicated genetic endpoint with multiple resources, unchanged behavior.
        /// Still enforces: today or future dates only.
        /// </summary>
        [HttpPost("dailyGeneticMultipleResources")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDailyGeneticMultipleResources([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            if (IsPastDayUtc(request.Date))
                return RejectPastDay(request.Date);
            
            var result = await _scheduling.ComputeDailyGeneticMultipleResourcesAsync(request.Date);
            return Ok(result);
        }

        /// <summary>
        /// Retrieves a dock rebalancing proposal for the specified date.
        /// Still enforces: today or future dates only.
        /// </summary>
        [HttpPost("rebalance/docks")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer) + "," + nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(RebalanceResultDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<RebalanceResultDto>> GetRebalanceProposal([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            if (IsPastDayUtc(request.Date))
                return RejectPastDay(request.Date);

            var result = await _scheduling.ComputeRebalanceDocksProposalAsync(request.Date);
            return Ok(result);
        }
    }
}
