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
    ///
    /// Endpoints exposed:
    /// - POST api/planning/schedule/daily            -> automatic selection policy (US 4.3.2)
    /// - POST api/planning/schedule/dailyHeuristics  -> dedicated heuristics execution
    /// - POST api/planning/schedule/dailyGenetic     -> dedicated genetic execution
    /// - POST api/planning/schedule/rebalance/docks  -> dock rebalancing proposal (US 4.3.3)
    ///
    /// Note:
    /// - The public request contract only contains the date.
    /// - Algorithm choice for /daily is performed inside the service layer.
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
        /// Computes the daily plan for the requested date using the automatic selection policy (US 4.3.2).
        /// The client provides only the date.
        ///
        /// Traceability:
        /// - The selected approach is returned in the plan warnings.
        /// - The selected approach is also written to logs by the service.
        /// </summary>
        [HttpPost("daily")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDaily([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            var result = await _scheduling.ComputeDailyAsync(request);
            return Ok(result);
        }

        /// <summary>
        /// Computes the daily plan using the dedicated heuristics endpoint.
        /// This endpoint always executes the heuristics approach and does not apply automatic selection.
        /// </summary>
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

        /// <summary>
        /// Computes the daily plan using the dedicated genetic algorithm endpoint.
        /// This endpoint always executes the genetic approach and does not apply automatic selection.
        /// </summary>
        [HttpPost("dailyGenetic")]
        [Authorize(Roles = nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(DailyPlanDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<DailyPlanDto>> ComputeDailyGenetic([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            var result = await _scheduling.ComputeDailyGeneticAsync(request.Date);
            return Ok(result);
        }

        /// <summary>
        /// Retrieves a dock rebalancing proposal for the specified date (US 4.3.3).
        /// The client provides only the date.
        /// </summary>
        [HttpPost("rebalance/docks")]
        [Authorize(Roles = nameof(Role.PortAuthorityOfficer) + "," + nameof(Role.LogisticsOperator))]
        [ProducesResponseType(typeof(RebalanceResultDto), StatusCodes.Status200OK)]
        [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<RebalanceResultDto>> GetRebalanceProposal([FromBody] ScheduleDailyRequestDto request)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            var result = await _scheduling.ComputeRebalanceDocksProposalAsync(request.Date);
            return Ok(result);
        }
    }
}
