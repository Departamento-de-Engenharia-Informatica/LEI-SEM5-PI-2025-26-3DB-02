using System;

namespace APBA_PlanningAPI.DTOs
{
    /// <summary>
    /// Defines the available scheduling strategies that can be selected
    /// by the client or automatically chosen by the system.
    /// </summary>
    public enum SchedulingAlgorithm
    {
        /// <summary>
        /// Let the system automatically choose the most appropriate algorithm
        /// based on problem size and time constraints.
        /// </summary>
        AUTO = 0,

        /// <summary>
        /// Forces the use of the optimal (exact) algorithm.
        /// Suitable for small problem sizes.
        /// </summary>
        OPTIMAL = 1,

        /// <summary>
        /// Uses a heuristic-based algorithm (e.g., ATC, SPT, etc.).
        /// Suitable for medium-sized problem instances.
        /// </summary>
        HEURISTIC = 2,

        /// <summary>
        /// Uses a genetic algorithm to explore a large solution space.
        /// Recommended for large or time-constrained scenarios.
        /// </summary>
        GENETIC = 3
    }

    /// <summary>
    /// DTO sent by the SPA to request the execution of the daily scheduling
    /// algorithm (US 3.4.2 – "Schedule loading/unloading operations for a day").
    /// 
    /// The client does NOT provide the vessel visits or resource details.
    /// All operational data is retrieved internally from the system repositories.
    /// </summary>
    public sealed class ScheduleDailyRequestDto
    {
        /// <summary>
        /// Target day (UTC) for which the schedule must be generated.
        /// Time component is ignored; only the date is relevant.
        /// Example: 2025-02-14 means "plan all visits occurring on Feb 14".
        /// </summary>
        public DateOnly Date { get; set; }

        /// <summary>
        /// Defines which scheduling algorithm should be used.
        /// 
        /// If set to <see cref="SchedulingAlgorithm.AUTO"/>, the system will
        /// automatically select the most appropriate algorithm based on:
        /// - number of vessels,
        /// - operational complexity,
        /// - available computation time.
        /// </summary>
        public SchedulingAlgorithm Algorithm { get; set; } = SchedulingAlgorithm.AUTO;

        /// <summary>
        /// Maximum time (in seconds) that the system is allowed to spend
        /// computing the schedule.
        /// 
        /// This value is used by the automatic selection logic to decide
        /// whether to use an exact, heuristic, or genetic algorithm.
        /// </summary>
        public int TimeLimitSeconds { get; set; } = 10;
    }
}
