using System;
using System.Collections.Generic;

namespace APBA_PortManagementAPI.Backend.Planning.DTOs
{
    /// <summary>
    /// Response DTO returned by the Planning module when computing the
    /// daily schedule (US 3.4.2). It contains summary metrics and the
    /// full list of computed assignments for the target date.
    /// 
    /// Notes:
    /// - No persistence is performed; this object is recomputed on demand.
    /// - Times are expressed as relative integer hours for this sprint.
    /// - Resource/staff identifiers are consistent with the rest of the API.
    /// </summary>
    public sealed class DailyPlanDto
    {
        /// <summary>
        /// Target day for which the schedule was computed (UTC date; time ignored).
        /// </summary>
        public DateOnly Date { get; init; }

        /// <summary>
        /// Sum of all delays across scheduled vessels, expressed in minutes.
        /// The delay for a vessel is max(0, (end + 1) - desiredDeparture) * 60,
        /// following the sprint specification.
        /// </summary>
        public int TotalDelayMinutes { get; init; }

        /// <summary>
        /// Number of vessels that received a valid assignment.
        /// </summary>
        public int ScheduledVessels { get; init; }

        /// <summary>
        /// Number of vessels that could not be scheduled (e.g., lack of resources/staff).
        /// </summary>
        public int UnscheduledVessels { get; init; }

        /// <summary>
        /// Ordered list of computed assignments (one per vessel operation).
        /// The order typically reflects the sequencing produced by the algorithm.
        /// </summary>
        public IReadOnlyList<ScheduledAssignmentDto> Assignments { get; init; } =
            Array.Empty<ScheduledAssignmentDto>();

        /// <summary>
        /// Informational warnings emitted during the computation
        /// (e.g., infeasibility explanations or missing data).
        /// </summary>
        public IReadOnlyList<string> Warnings { get; init; } = Array.Empty<string>();
    }
}
