using APBA_PlanningAPI.DTOs;

namespace APBA_PlanningAPI.Services
{
    /// <summary>
    /// Application service contract for computing daily loading/unloading schedules (US 3.4.2).
    /// Implementations must fetch/coordinate operational data (via adapters) and return
    /// a transient plan without persisting results.
    /// </summary>
    public interface ISchedulingService
    {
        /// <summary>
        /// Computes the daily schedule for the given date using the configured algorithm.
        /// Results are not persisted and can be recomputed on demand.
        /// </summary>
        /// <param name="date">Target UTC date (time ignored) to plan.</param>
        Task<DailyPlanDto> ComputeDailyAsync(ScheduleDailyRequestDto request);

        
        /// <summary>
        /// Computes the daily vessel scheduling plan for the specified date using
        /// an alternative heuristic algorithm.
        /// </summary>
        /// <remarks>
        /// The algorithm may combine multiple heuristics (e.g., ETA, ETD, SPT, MST)
        /// or use a meta-heuristic such as ATC (Apparent Tardiness Cost) to produce
        /// a near-optimal sequence of vessel operations.
        /// 
        /// The resulting <see cref="DailyPlanDto"/> encapsulates:
        /// - the input date,
        /// - the ordered list of vessels for that day,
        /// - estimated start and finish times,
        /// - and the total delay cost metric.
        /// </remarks>
        /// <param name="date">
        /// The target date for which the scheduling plan is to be generated.
        /// </param>
        /// <returns>
        /// A <see cref="DailyPlanDto"/> representing the computed daily schedule.
        /// </returns>
        Task<DailyPlanDto> ComputeDailyAnotherAlgorithmAsync(DateOnly date);

        /// <summary>
        /// Computes the daily vessel scheduling plan using a Genetic Algorithm (GA).
        /// </summary>
        /// <remarks>
        /// This method leverages an evolutionary approach to find the optimal sequence of 
        /// vessel operations. It evaluates multiple generations of permutations to 
        /// minimize the total delay, making it suitable for complex scenarios where 
        /// standard heuristics might fall into local optima.
        /// </remarks>
        /// <param name="date">
        /// The target date for which the genetic-based schedule is computed.
        /// </param>
        /// <returns>
        /// A <see cref="DailyPlanDto"/> containing the evolved sequence of vessel assignments.
        /// </returns>
        Task<DailyPlanDto> ComputeDailyGeneticAsync(DateOnly date);

        /// <summary>
        /// Computes a dock rebalancing proposal to optimize vessel distribution across 
        /// active berths (US 4.3.3).
        /// </summary>
        /// <remarks>
        /// This service evaluates the current state of the port and uses a Greedy 
        /// Rebalancing algorithm in Prolog to suggest movements. It specifically 
        /// accounts for:
        /// <list type="bullet">
        /// <item><description>Berth maintenance status (filtering out inactive docks).</description></item>
        /// <item><description>Resource density (crane availability and setup times).</description></item>
        /// <item><description>Quadratic congestion scoring to ensure even vessel distribution.</description></item>
        /// </list>
        /// The result provides the mathematical improvement metrics and human-readable 
        /// justifications for each suggested vessel move.
        /// </remarks>
        /// <param name="date">
        /// The date for which the port's congestion and dock availability should be analyzed.
        /// </param>
        /// <returns>
        /// A <see cref="RebalanceResultDto"/> containing the performance report, 
        /// action logs, and the proposed assignments.
        /// </returns>
        Task<RebalanceResultDto> ComputeRebalanceDocksProposalAsync(DateOnly date);
    }
}