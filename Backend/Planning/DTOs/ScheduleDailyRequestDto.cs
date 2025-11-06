using System;

namespace APBA_PortManagementAPI.Backend.Planning.DTOs
{
    /// <summary>
    /// DTO sent by the SPA to request the execution of the daily scheduling
    /// algorithm (US 3.4.2 – "Schedule loading/unloading operations for a day").
    /// 
    /// The client does NOT provide the vessel visits or resources. The planning
    /// module itself will retrieve all required operational data from the
    /// existing back-end APIs (Vessel Visits, Resources, Staff, etc.).
    /// </summary>
    public sealed class ScheduleDailyRequestDto
    {
        /// <summary>
        /// Target day (UTC) for which the schedule must be generated.
        /// Time component is ignored; only the date is relevant.
        /// Example: 2025-02-14 means "plan all visits occurring on Feb 14".
        /// </summary>
        public DateOnly Date { get; set; }
    }
}