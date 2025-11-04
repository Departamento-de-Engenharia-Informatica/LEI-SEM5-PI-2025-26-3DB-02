using System.Collections.Generic;

namespace APBA_PortManagementAPI.Backend.Planning.DTOs
{
    /// <summary>
    /// Request object to define the input for scheduling vessel operations for a given day.
    /// The client sends this to trigger the daily planning.
    /// </summary>
    public class ScheduleDailyRequestDto
    {
        /// <summary>
        /// List of vessel visits to be scheduled.
        /// Each item contains the necessary base info (ETA, ETD, load/unload times, etc.).
        /// </summary>
        public List<VesselVisitDto> Visits { get; set; } = new();
    }

    /// <summary>
    /// Data structure representing the required minimal data for a vessel visit,
    /// used as raw input to the scheduling algorithm.
    /// </summary>
    public class VesselVisitDto
    {
        public string VesselName { get; set; } = string.Empty;
        public int Eta { get; set; }          // Relative hour of ETA
        public int Tdep { get; set; }         // Relative hour of departure
        public int UnloadHours { get; set; }  // Hours to unload cargo
        public int LoadHours { get; set; }    // Hours to load cargo
    }
}