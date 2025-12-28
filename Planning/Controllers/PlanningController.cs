using System;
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

        private static bool IsPastDayUtc(DateOnly date)
        {
            var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
            return date < todayUtc;
        }

        private ActionResult RejectPastDay(DateOnly date)
        {
            ModelState.AddModelError(nameof(ScheduleDailyRequestDto.Date),
                $"Date must be today or a future day (UTC). Received: {date:yyyy-MM-dd}.");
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
