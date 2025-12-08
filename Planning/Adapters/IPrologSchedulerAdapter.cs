using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace APBA_PlanningAPI.Adapters
{
    /// <summary>
    /// Abstraction over the Prolog execution boundary. Allows mocking in tests and
    /// swapping the transport (process vs HTTP) without touching application services.
    /// </summary>
    public interface IPrologSchedulerAdapter
    {
        /// <summary>
        /// Runs the Prolog scheduling goal and returns the computed sequence and total delay.
        /// </summary>
        /// <returns>
        /// sequence: ordered list of items (name, startUnload, endLoad)<br/>
        /// totalDelayHours: total delay in hours (as produced by Prolog)
        /// </returns>
        Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunAsync(DateOnly date);
        
        /// <summary>
        /// Runs the Prolog-based heuristic scheduler for the given date and
        /// returns the computed vessel sequence and the total delay (in hours).
        /// </summary>
        /// <param name="date">
        /// The day (UTC boundary) to consider; vessel visits with ETA on or after
        /// this date are included in the heuristic planning.
        /// </param>
        /// <remarks>
        /// The concrete heuristic (e.g., EAT, EDT, SPT, MST, ATC, or a weighted combo)
        /// is selected/configured on the Prolog side. All time values are in hours.
        /// </remarks>
        /// <example>
        /// var (sequence, totalDelay) = await _prolog.RunHeuristicsAsync(new DateOnly(2025, 11, 12));
        /// </example>
        Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunHeuristicsAsync(DateOnly date);
        
        /// <summary>
        /// Asynchronously runs the algorithm to compute the schedule with multiple resources and returns the sequence of assignments with total delay.
        /// </summary>
        /// <param name="date">The date for which to compute the schedule.</param>
        /// <returns>
        /// A task that represents the asynchronous operation. The task result contains a tuple:
        /// - A list of <see cref="PrologSequenceItemMultipleResources"/> representing the sequence of vessel assignments.
        /// - An integer representing the total delay in hours.
        /// </returns>
        Task<(IReadOnlyList<PrologSequenceItemMultipleResources> sequence, int totalDelayHours)> RunAlgorithmMultipleResourcesAsync(DateOnly date);
        
        Task<(IReadOnlyList<PrologSequenceItem> sequence, int totalDelayHours)> RunGeneticAsync(DateOnly date);
    }

    /// <summary>
    /// Item of the sequence returned by Prolog (shape matches run.pl JSON).
    /// </summary>
    public sealed record PrologSequenceItem
    {
        public string Name { get; init; } = string.Empty;
        public int StartUnload { get; init; }
        public int EndLoad { get; init; }
        public int ArrivalHour { get; set; }
        public int? DesiredDeparture { get; init; }
    }

    /// <summary>
    /// Represents a single item in the scheduling sequence with multiple resources and staff.
    /// </summary>
    public sealed record PrologSequenceItemMultipleResources
    {
        /// <summary>
        /// The delay in minutes for the vessel.
        /// </summary>
        public int DelayMinutes { get; set; }

        /// <summary>
        /// The estimated time of arrival (ETA) in hours.
        /// </summary>
        public int EtaHour { get; set; }

        /// <summary>
        /// The name of the vessel.
        /// </summary>
        public string Name { get; init; } = string.Empty;

        /// <summary>
        /// The start hour for unloading the vessel.
        /// </summary>
        public int StartUnload { get; init; }

        /// <summary>
        /// The end hour for loading the vessel.
        /// </summary>
        public int EndLoad { get; init; }
        
        /// <summary>
        /// The desired departure hour of the vessel, if specified.
        /// </summary>
        public int? DesiredDeparture { get; init; }

        /// <summary>
        /// The dock ID where the vessel is located.
        /// </summary>
        public string DockId { get; init; } = string.Empty;

        /// <summary>
        /// The crane ID assigned to the vessel.
        /// </summary>
        public string CraneId { get; init; } = string.Empty;

        /// <summary>
        /// The storage area ID where the vessel is assigned.
        /// </summary>
        public string StorageId { get; init; } = string.Empty;

        /// <summary>
        /// A list of staff IDs associated with the vessel.
        /// </summary>
        public List<string> StaffIds { get; init; } = [];
    }
}