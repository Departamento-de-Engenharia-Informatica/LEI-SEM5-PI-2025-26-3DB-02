using System;
using System.Threading.Tasks;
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
        Task<DailyPlanDto> ComputeDailyAsync(DateOnly date);
        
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
        
        
        Task<DailyPlanDto> ComputeDailyGeneticAsync(DateOnly date);
    }
}