using System.Collections.Generic;

namespace APBA_PlanningAPI.DTOs
{
    /// <summary>
    /// Response DTO describing the concrete scheduling decision for a single vessel:
    /// allocated resources, start/end interval, desired departure and resulting delay.
    /// 
    /// All time values are integer hours relative to the planning day's baseline.
    /// </summary>
    public sealed class ScheduledAssignmentDto
    {
        /// <summary>
        /// Vessel identifier used across the system (e.g., IMO or internal ID).
        /// </summary>
        public string VesselId { get; init; } = string.Empty;

        /// <summary>
        /// Assigned dock identifier (one vessel per dock at a time).
        /// </summary>
        public string? DockId { get; init; }

        /// <summary>
        /// Assigned crane identifier (one crane per operation).
        /// </summary>
        public string? CraneId { get; init; }

        /// <summary>
        /// Assigned storage area identifier (single storage considered for this sprint).
        /// </summary>
        public string? StorageId { get; init; }

        /// <summary>
        /// Staff identifiers assigned to this operation. At this stage a single
        /// qualified staff member is enough to satisfy the constraint, but the
        /// list shape supports future extensions (multiple staff).
        /// </summary>
        public IReadOnlyList<string> StaffIds { get; init; } = new List<string>();

        /// <summary>
        /// Start hour of unloading (inclusive), relative to the planning day baseline.
        /// </summary>
        public int StartHour { get; init; }

        /// <summary>
        /// End hour of loading (inclusive), relative to the planning day baseline.
        /// </summary>
        public int EndHour { get; init; }

        /// <summary>
        /// The estimated time of arrival (ETA) in hours.
        /// </summary>
        public int ArrivalHour { get; set; }
        
        /// <summary>
        /// Desired departure hour (relative). Used to compute delay. If this field
        /// is not available from upstream services, it can be 0 and the delay will
        /// be derived at the aggregator level.
        /// </summary>
        public int DesiredDepartureHour { get; init; }

        /// <summary>
        /// Delay for this vessel, in minutes. Computed as
        /// max(0, (EndHour + 1) - DesiredDepartureHour) * 60.
        /// </summary>
        public int DelayMinutes { get; init; }
    }
}
