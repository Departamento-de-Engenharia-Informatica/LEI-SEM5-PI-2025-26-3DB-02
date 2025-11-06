using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Planning.Adapters.Prolog;
using APBA_PortManagementAPI.Backend.Planning.DTOs;

namespace APBA_PortManagementAPI.Backend.Planning.Services
{
    /// <summary>
    /// Computes the daily plan for vessel operations (load/unload).
    /// Calls Prolog for the optimal sequence and calculates per-vessel delay.
    /// </summary>
    public sealed class SchedulingService : ISchedulingService
    {
        private readonly IPrologSchedulerAdapter _prolog;

        public SchedulingService(IPrologSchedulerAdapter prolog)
        {
            _prolog = prolog ?? throw new ArgumentNullException(nameof(prolog));
        }

        public async Task<DailyPlanDto> ComputeDailyAsync(DateOnly date)
        {
            // 1) Ask Prolog for the optimal sequence and total delay (HOURS).
            var (seq, totalDelayHours) = await _prolog.RunAsync().ConfigureAwait(false);

            // 2) Strongly-typed mapping (no dynamics, no null surprises).
            var steps = seq ?? Array.Empty<PrologSequenceItem>();

            var assignments = steps.Select(s =>
            {
                // All values are in HOURS
                var desiredDeparture = s.DesiredDeparture ?? 0;
                var possibleDeparture = s.EndLoad + 1; // after load finishes, can depart next hour
                var delayHours = Math.Max(0, possibleDeparture - desiredDeparture);
                var delayMinutes = checked(delayHours * 60);

                return new ScheduledAssignmentDto
                {
                    VesselId = s.Name,
                    StartHour = s.StartUnload,
                    EndHour = s.EndLoad,
                    DesiredDepartureHour = desiredDeparture,
                    DelayMinutes = delayMinutes,

                    // placeholders until you wire real resources
                    DockId = "D1",
                    CraneId = "CR-01",
                    StorageId = "YARD-A",
                    StaffIds = new[] { "S1" }
                };
            }).ToList();

            // 3) Aggregate delay (minutes). If you prefer Prolog's aggregate: use totalDelayHours * 60.
            var totalDelayMinutes = assignments.Sum(a => a.DelayMinutes);
            // var totalDelayMinutes = totalDelayHours * 60;

            return new DailyPlanDto
            {
                Date = date,
                TotalDelayMinutes = totalDelayMinutes,
                ScheduledVessels = assignments.Count,
                UnscheduledVessels = 0,
                Assignments = assignments,
                Warnings = Array.Empty<string>()
            };
        }
    }
}
