using APBA_PlanningAPI.DTOs;

namespace APBA_PlanningAPI.Services
{
    /// <summary>
    /// Application service contract for computing daily loading and unloading schedules (US 3.4.2).
    /// Implementations must fetch and coordinate operational data (via adapters and repositories)
    /// and return a transient plan without persisting results.
    /// </summary>
    public interface ISchedulingService
    {
        /// <summary>
        /// Computes the daily schedule for the given date using the automatic selection policy (US 4.3.2).
        /// The client provides only the date, and the service selects the most suitable approach
        /// (optimal, heuristic, or genetic) based on instance scale and internal computation constraints.
        /// </summary>
        /// <remarks>
        /// Traceability requirements:
        /// - The selected approach must be explicitly indicated in the returned plan,
        ///   typically via the plan warnings list.
        /// - The selected approach must also be logged.
        /// </remarks>
        /// <param name="request">Request DTO containing only the target date.</param>
        /// <returns>A <see cref="DailyPlanDto"/> representing the computed daily schedule.</returns>
        Task<DailyPlanDto> ComputeDailyAsync(ScheduleDailyRequestDto request);

        /// <summary>
        /// Computes the daily vessel scheduling plan for the specified date using a dedicated heuristic algorithm.
        /// This is a dedicated endpoint path, and it always runs the heuristic approach,
        /// ignoring any automatic selection policy.
        /// </summary>
        /// <remarks>
        /// The heuristic can be ATC or any other heuristic strategy available in the Prolog module.
        /// The returned plan should include traceability text indicating the heuristic used.
        /// </remarks>
        /// <param name="date">The target date for which the heuristic schedule should be computed.</param>
        /// <returns>A <see cref="DailyPlanDto"/> representing the computed heuristic schedule.</returns>
        Task<DailyPlanDto> ComputeDailyAnotherAlgorithmAsync(DateOnly date);
        
        /// <summary>
        /// Computes the daily vessel scheduling plan for the specified date using the 
        /// Multiple Resources algorithm (Cranes, Staff, Docks, and Storage).
        /// This is a dedicated endpoint path that ignores the automatic selection policy.
        /// </summary>
        /// <remarks>
        /// This algorithm is specifically designed for medium-to-high complexity scenarios
        /// where parallel resource assignment is critical for performance.
        /// </remarks>
        /// <param name="date">The target date for which the schedule should be computed.</param>
        /// <returns>A <see cref="DailyPlanDto"/> representing the multi-resource optimized schedule.</returns>
        Task<DailyPlanDto> ComputeDailyMultipleResourcesAsync(DateOnly date);

        /// <summary>
        /// Computes the daily vessel scheduling plan for the specified date using a Genetic Algorithm (GA).
        /// This is a dedicated endpoint path, and it always runs the genetic approach,
        /// ignoring any automatic selection policy.
        /// </summary>
        /// <remarks>
        /// The returned plan should include traceability text indicating that the GA was used.
        /// </remarks>
        /// <param name="date">The target date for which the genetic schedule should be computed.</param>
        /// <returns>A <see cref="DailyPlanDto"/> representing the computed genetic schedule.</returns>
        Task<DailyPlanDto> ComputeDailyGeneticAsync(DateOnly date);
        
        /// <summary>
        /// Computes the daily vessel scheduling plan for the specified date using a Genetic Algorithm (GA) 
        /// with advanced multiple resource allocation.
        /// </summary>
        /// <remarks>
        /// This method optimizes the assignment of Docks, Cranes, Storage Areas, and specific Staff members 
        /// (e.g., parallel assignment of different operators) simultaneously within the meta-heuristic process.
        /// The output includes dynamic resource mapping instead of static defaults.
        /// </remarks>
        /// <param name="date">The target date for which the multi-resource genetic schedule should be computed.</param>
        /// <returns>A <see cref="DailyPlanDto"/> containing assignments with dynamic resource and staff distribution.</returns>
        Task<DailyPlanDto> ComputeDailyGeneticMultipleResourcesAsync(DateOnly date);

        /// <summary>
        /// Computes a dock rebalancing proposal to optimize vessel distribution across active berths (US 4.3.3).
        /// This operation is independent of daily sequencing, and focuses on spatial distribution
        /// and congestion reduction, producing a proposal and traceability logs.
        /// </summary>
        /// <remarks>
        /// The result provides:
        /// - performance metrics before and after optimization,
        /// - human-readable action logs describing why a movement is suggested,
        /// - and a proposed vessel-to-dock assignment list.
        /// </remarks>
        /// <param name="date">The target date for which port congestion and dock availability are analyzed.</param>
        /// <returns>A <see cref="RebalanceResultDto"/> containing the proposal and its metrics.</returns>
        Task<RebalanceResultDto> ComputeRebalanceDocksProposalAsync(DateOnly date);
    }
}
