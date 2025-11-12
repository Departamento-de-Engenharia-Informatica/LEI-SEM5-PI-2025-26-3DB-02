using System.Collections.Generic;
using System.Threading.Tasks;

namespace APBA_PortManagementAPI.Backend.Planning.Adapters.Prolog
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
    }

    /// <summary>
    /// Item of the sequence returned by Prolog (shape matches run.pl JSON).
    /// </summary>
    public sealed record PrologSequenceItem
    {
        public string Name { get; init; } = string.Empty;
        public int StartUnload { get; init; }
        public int EndLoad { get; init; }
        public int? DesiredDeparture { get; init; }
    }
}