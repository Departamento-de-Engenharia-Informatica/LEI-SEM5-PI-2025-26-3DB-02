using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using APBA_PlanningAPI.Adapters;
using APBA_PlanningAPI.DTOs;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using APBA_PortManagementAPI.Backend.Domain.Vessels;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits;
using Microsoft.Extensions.Logging;

namespace APBA_PlanningAPI.Services
{
    /// <summary>
    /// Computes daily plans for vessel operations (loading and unloading).
    /// Delegates sequencing decisions to Prolog and maps the result into DTOs used by the SPA.
    ///
    /// US 4.3.2:
    /// - The client does not choose the algorithm.
    /// - The service selects the most suitable algorithm automatically based on instance scale
    ///   and a server side computation time policy.
    /// - The selected approach is written to logs and returned in the plan warnings.
    /// </summary>
    public sealed class SchedulingService : ISchedulingService
    {
        private readonly IPrologSchedulerAdapter _prolog;
        private readonly IDockRepository _dockRepo;
        private readonly IStorageAreaRepository _storageRepo;
        private readonly IOperationalStaffRepository _staffRepo;
        private readonly IVesselVisitRepository _vesselVisitRepo;
        private readonly IVesselRepository _vesselRepo;
        private readonly ILogger<SchedulingService> _logger;

        /// <summary>
        /// Server side policy for the computation time budget.
        /// This value is not exposed in the public API request DTO.
        /// </summary>
        private const int DefaultTimeLimitSeconds = 3600;

        /// <summary>
        /// Internal enumeration for algorithm selection.
        /// It is kept inside the service so it does not appear in Swagger request schemas.
        /// </summary>
        private enum SchedulingAlgorithm
        {
            OPTIMAL = 0,
            HEURISTIC = 1,
            GENETIC = 2
        }

        /// <summary>
        /// Represents the decision output of the algorithm selection policy (US 4.3.2).
        /// </summary>
        private sealed record Selection(
            SchedulingAlgorithm Selected,
            string Reason,
            int Vessels,
            int Operations,
            int Cranes,
            int Docks,
            int TimeLimitSeconds
        );

        /// <summary>
        /// Initializes a new instance of <see cref="SchedulingService"/>.
        /// </summary>
        public SchedulingService(
            IPrologSchedulerAdapter prolog,
            IStorageAreaRepository storageRepo,
            IOperationalStaffRepository staffRepo,
            IDockRepository dockRepo,
            IVesselVisitRepository vesselVisitRepo,
            IVesselRepository vesselRepo,
            ILogger<SchedulingService> logger)
        {
            _prolog = prolog ?? throw new ArgumentNullException(nameof(prolog));
            _storageRepo = storageRepo;
            _staffRepo = staffRepo;
            _dockRepo = dockRepo;
            _vesselVisitRepo = vesselVisitRepo;
            _vesselRepo = vesselRepo;
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        /// <summary>
        /// Selects the most appropriate scheduling approach based on instance scale and a server side time policy.
        ///
        /// Policy example aligned with US 4.3.2:
        /// - Small instances: optimal
        /// - Medium instances: heuristic
        /// - Large instances: genetic
        ///
        /// Time constraints:
        /// - If the allowed time budget is extremely low, prefer heuristics.
        /// </summary>
        private static Selection SelectAlgorithm(
            int vessels,
            int operations,
            int cranes,
            int docks,
            int timeLimitSeconds)
        {
            var timeLimit = timeLimitSeconds <= 0 ? 10 : timeLimitSeconds;

            if (timeLimit <= 2)
            {
                return new Selection(
                    SchedulingAlgorithm.HEURISTIC,
                    $"AUTO policy, timeLimitSeconds={timeLimit} is low",
                    vessels, operations, cranes, docks, timeLimit
                );
            }

            if (vessels <= 4 && operations <= 25)
            {
                return new Selection(
                    SchedulingAlgorithm.OPTIMAL,
                    $"AUTO policy, small instance, vessels={vessels}, operations={operations}",
                    vessels, operations, cranes, docks, timeLimit
                );
            }

            if (vessels <= 10 && operations <= 80)
            {
                return new Selection(
                    SchedulingAlgorithm.HEURISTIC,
                    $"AUTO policy, medium instance, vessels={vessels}, operations={operations}",
                    vessels, operations, cranes, docks, timeLimit
                );
            }

            return new Selection(
                SchedulingAlgorithm.GENETIC,
                $"AUTO policy, large instance, vessels={vessels}, operations={operations}",
                vessels, operations, cranes, docks, timeLimit
            );
        }

        /// <summary>
        /// Computes the daily plan for the specified date, determining vessel assignments, delays, and warnings.
        ///
        /// US 4.3.2:
        /// - The service selects the most suitable approach based on problem scale and time budget.
        /// - The chosen approach is explicitly indicated in the returned plan and in logs for traceability.
        /// </summary>
        /// <param name="request">Request containing only the target date.</param>
        public async Task<DailyPlanDto> ComputeDailyAsync(ScheduleDailyRequestDto request)
        {
            var date = request.Date;

            var warnings = new List<string>();
            var assignments = new List<ScheduledAssignmentDto>();

            var allVisits = await _vesselVisitRepo.GetAllAsync();

            var startOfDay = date.ToDateTime(TimeOnly.MinValue);

            // Keeping your existing filter to avoid changing behavior.
            var filteredVisits = allVisits.Where(v => v.ETA >= startOfDay).ToList();

            // Compute scale metrics (US 4.3.2)
            var vessels = filteredVisits.Count;
            var docks = filteredVisits.Select(v => v.AssignedDock).Distinct().Count();
            var operations = vessels * 2;

            var allDocks = await _dockRepo.GetAllAsync();
            var cranes = allDocks
                .SelectMany(d => d.Resources)
                .Count(r => r.ResourceType is ResourceType.STS_Crane or ResourceType.Yard_Crane);

            var sel = SelectAlgorithm(vessels, operations, cranes, docks, DefaultTimeLimitSeconds);

            // Traceability, returned plan
            warnings.Add($"SelectedAlgorithm: {sel.Selected}");
            warnings.Add($"SelectionReason: {sel.Reason}");
            warnings.Add($"SelectionMetrics: V={sel.Vessels},O={sel.Operations},C={sel.Cranes},D={sel.Docks},T={sel.TimeLimitSeconds}s");

            // Traceability, logs
            _logger.LogInformation(
                "Scheduling selector decision, selected={Selected}, reason={Reason}, V={V}, O={O}, C={C}, D={D}, timeLimitSeconds={T}",
                sel.Selected, sel.Reason, sel.Vessels, sel.Operations, sel.Cranes, sel.Docks, sel.TimeLimitSeconds
            );

            var started = DateTime.UtcNow;

            switch (sel.Selected)
            {
                case SchedulingAlgorithm.OPTIMAL:
                {
                    // Keep existing behavior, if the day is complex, use multiple resources strategy.
                    if (filteredVisits.Count >= 10)
                    {
                        warnings.Add("Algorithm used: Multiple resources scheduling");

                        var (multipleSeq, _) = await _prolog.RunAlgorithmMultipleResourcesAsync(date).ConfigureAwait(false);

                        assignments.AddRange(from s in multipleSeq
                            let desiredDeparture = s.DesiredDeparture ?? 0
                            let possibleDeparture = s.EndLoad
                            let delayHours = Math.Max(0, possibleDeparture - desiredDeparture)
                            let delayMinutes = checked(delayHours * 60)
                            select new ScheduledAssignmentDto
                            {
                                VesselId = s.Name,
                                StartHour = s.StartUnload,
                                EndHour = s.EndLoad,
                                ArrivalHour = s.EtaHour,
                                DesiredDepartureHour = desiredDeparture,
                                DelayMinutes = delayMinutes,
                                DockId = s.DockId,
                                CraneId = s.CraneId,
                                StorageId = s.StorageId,
                                StaffIds = s.StaffIds
                            });

                        break;
                    }

                    warnings.Add("Algorithm used: Optimal brute force");

                    var (optimalSeq, _) = await _prolog.RunAsync(date).ConfigureAwait(false);
                    var allVessels = await _vesselRepo.GetAllAsync();

                    foreach (var s in optimalSeq)
                    {
                        var desiredDeparture = s.DesiredDeparture ?? 0;
                        var possibleDeparture = s.EndLoad + 1;
                        var delayHours = Math.Max(0, possibleDeparture - desiredDeparture);
                        var delayMinutes = checked(delayHours * 60);

                        var vessel = allVessels.FirstOrDefault(v => v.Name.ToString() == s.Name);
                        if (vessel == null)
                        {
                            warnings.Add($"Vessel with name {s.Name} not found.");
                            continue;
                        }

                        var realVisit = allVisits.FirstOrDefault(v => v.VesselId.ToString() == vessel.Id.ToString());
                        if (realVisit == null)
                        {
                            warnings.Add($"Vessel visit for {vessel.Name} (IMO: {vessel.Id}) not found.");
                            continue;
                        }

                        var dock = await _dockRepo.GetByIdAsync(realVisit.AssignedDock);
                        if (dock == null)
                        {
                            warnings.Add($"Dock for visit {realVisit.Id} not found in repository.");
                            continue;
                        }

                        var crane = dock.Resources.FirstOrDefault(r =>
                            r.ResourceType is ResourceType.STS_Crane or ResourceType.Yard_Crane);
                        if (crane == null)
                        {
                            warnings.Add($"No suitable crane found for Dock {dock.Id}.");
                            continue;
                        }

                        var storage = await _storageRepo.GetByIdAsync(new StringId<StorageArea>("SA-YARD-A-NORTH"));
                        var staff = await _staffRepo.GetByIdAsync(new MecanographicNumber("0000000001"));

                        if (storage == null || staff == null)
                            continue;

                        ValidateAssignment(dock, crane, storage, staff, date);

                        assignments.Add(new ScheduledAssignmentDto
                        {
                            VesselId = s.Name,
                            StartHour = s.StartUnload,
                            EndHour = s.EndLoad,
                            ArrivalHour = s.ArrivalHour,
                            DesiredDepartureHour = desiredDeparture,
                            DelayMinutes = delayMinutes,
                            DockId = dock.Id.ToString(),
                            CraneId = crane.Id.ToString(),
                            StorageId = storage.Id.ToString(),
                            StaffIds = new List<string> { staff.Name.ToString() }
                        });
                    }

                    break;
                }

                case SchedulingAlgorithm.HEURISTIC:
                {
                    warnings.Add("Algorithm used: Heuristic scheduling");

                    var (heurSeq, _) = await _prolog.RunHeuristicsAsync(date).ConfigureAwait(false);
                    var allVessels = await _vesselRepo.GetAllAsync();

                    if (heurSeq.Count == 0)
                        warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");

                    foreach (var s in heurSeq)
                    {
                        var desiredDeparture = s.DesiredDeparture ?? 0;
                        var possibleDeparture = s.EndLoad + 1;
                        var delayHours = Math.Max(0, possibleDeparture - desiredDeparture);
                        var delayMinutes = checked(delayHours * 60);

                        var vessel = allVessels.FirstOrDefault(v => v.Name.ToString() == s.Name);
                        if (vessel == null)
                        {
                            warnings.Add($"Vessel with name {s.Name} not found.");
                            continue;
                        }

                        var realVisit = allVisits.FirstOrDefault(v => v.VesselId.ToString() == vessel.Id.ToString());
                        if (realVisit == null)
                        {
                            warnings.Add($"Vessel visit for {vessel.Name} (IMO: {vessel.Id}) not found.");
                            continue;
                        }

                        var dock = await _dockRepo.GetByIdAsync(realVisit.AssignedDock);
                        if (dock == null)
                        {
                            warnings.Add($"Dock for visit {realVisit.Id} not found in repository.");
                            continue;
                        }

                        var crane = dock.Resources.FirstOrDefault(r =>
                            r.ResourceType is ResourceType.STS_Crane or ResourceType.Yard_Crane);
                        if (crane == null)
                        {
                            warnings.Add($"No suitable crane found for Dock {dock.Id}.");
                            continue;
                        }

                        var storage = await _storageRepo.GetByIdAsync(new StringId<StorageArea>("SA-YARD-A-NORTH"));
                        var staff = await _staffRepo.GetByIdAsync(new MecanographicNumber("0000000001"));

                        if (storage == null || staff == null)
                            continue;

                        ValidateAssignment(dock, crane, storage, staff, date);

                        assignments.Add(new ScheduledAssignmentDto
                        {
                            VesselId = s.Name,
                            StartHour = s.StartUnload,
                            EndHour = s.EndLoad,
                            ArrivalHour = s.ArrivalHour,
                            DesiredDepartureHour = desiredDeparture,
                            DelayMinutes = delayMinutes,
                            DockId = dock.Id.ToString(),
                            CraneId = crane.Id.ToString(),
                            StorageId = storage.Id.ToString(),
                            StaffIds = new List<string> { staff.Name.ToString() }
                        });
                    }

                    break;
                }

                case SchedulingAlgorithm.GENETIC:
                {
                    warnings.Add("Algorithm used: Genetic scheduling");

                    var (gaSeq, _) = await _prolog.RunGeneticAsync(date).ConfigureAwait(false);
                    var allVessels = await _vesselRepo.GetAllAsync();

                    if (gaSeq.Count == 0)
                        warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");

                    foreach (var s in gaSeq)
                    {
                        var desiredDeparture = s.DesiredDeparture ?? 0;
                        var possibleDeparture = s.EndLoad + 1;
                        var delayHours = Math.Max(0, possibleDeparture - desiredDeparture);
                        var delayMinutes = checked(delayHours * 60);

                        var vessel = allVessels.FirstOrDefault(v => v.Name.ToString() == s.Name);
                        if (vessel == null)
                        {
                            warnings.Add($"Vessel with name {s.Name} not found.");
                            continue;
                        }

                        var realVisit = allVisits.FirstOrDefault(v => v.VesselId.ToString() == vessel.Id.ToString());
                        if (realVisit == null)
                        {
                            warnings.Add($"Vessel visit for {vessel.Name} (IMO: {vessel.Id}) not found.");
                            continue;
                        }

                        var dock = await _dockRepo.GetByIdAsync(realVisit.AssignedDock);
                        if (dock == null)
                        {
                            warnings.Add($"Dock for visit {realVisit.Id} not found in repository.");
                            continue;
                        }

                        var crane = dock.Resources.FirstOrDefault(r =>
                            r.ResourceType is ResourceType.STS_Crane or ResourceType.Yard_Crane);
                        if (crane == null)
                        {
                            warnings.Add($"No suitable crane found for Dock {dock.Id}.");
                            continue;
                        }

                        var storage = await _storageRepo.GetByIdAsync(new StringId<StorageArea>("SA-YARD-A-NORTH"));
                        var staff = await _staffRepo.GetByIdAsync(new MecanographicNumber("0000000001"));

                        if (storage == null || staff == null)
                            continue;

                        ValidateAssignment(dock, crane, storage, staff, date);

                        assignments.Add(new ScheduledAssignmentDto
                        {
                            VesselId = s.Name,
                            StartHour = s.StartUnload,
                            EndHour = s.EndLoad,
                            ArrivalHour = s.ArrivalHour,
                            DesiredDepartureHour = desiredDeparture,
                            DelayMinutes = delayMinutes,
                            DockId = dock.Id.ToString(),
                            CraneId = crane.Id.ToString(),
                            StorageId = storage.Id.ToString(),
                            StaffIds = new List<string> { staff.Name.ToString() }
                        });
                    }

                    break;
                }
            }

            var totalDelayMinutes = assignments.Sum(a => a.DelayMinutes);

            var elapsedMs = (int)(DateTime.UtcNow - started).TotalMilliseconds;
            _logger.LogInformation(
                "Scheduling finished, algo={Algo}, elapsedMs={Elapsed}, totalDelayMinutes={Delay}, vesselsScheduled={Count}",
                sel.Selected, elapsedMs, totalDelayMinutes, assignments.Count
            );

            return new DailyPlanDto
            {
                Date = date,
                TotalDelayMinutes = totalDelayMinutes,
                ScheduledVessels = assignments.Count,
                Assignments = assignments,
                Warnings = warnings.ToArray()
            };
        }

        /// <summary>
        /// Computes the daily scheduling plan for a specific date using the dedicated heuristics approach.
        /// This method is used by the dedicated heuristics endpoint, and does not apply automatic selection.
        /// </summary>
        public async Task<DailyPlanDto> ComputeDailyAnotherAlgorithmAsync(DateOnly date)
        {
            var (seq, _) = await _prolog.RunHeuristicsAsync(date).ConfigureAwait(false);
            var allVessels = await _vesselRepo.GetAllAsync();
            var allVisits = await _vesselVisitRepo.GetAllAsync();
            var assignments = new List<ScheduledAssignmentDto>();
            var warnings = new List<string>();

            if (seq.Count == 0)
                warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");

            warnings.Add("Algorithm used: Heuristic scheduling");

            foreach (var s in seq)
            {
                var desiredDeparture = s.DesiredDeparture ?? 0;
                var possibleDeparture = s.EndLoad + 1;
                var delayHours = Math.Max(0, possibleDeparture - desiredDeparture);
                var delayMinutes = checked(delayHours * 60);

                var vessel = allVessels.FirstOrDefault(v => v.Name.ToString() == s.Name);
                if (vessel == null)
                {
                    warnings.Add($"Vessel with name {s.Name} not found.");
                    continue;
                }

                var realVisit = allVisits.FirstOrDefault(v => v.VesselId.ToString() == vessel.Id.ToString());
                if (realVisit == null)
                {
                    warnings.Add($"Vessel visit for {vessel.Name} (IMO: {vessel.Id}) not found.");
                    continue;
                }

                var dock = await _dockRepo.GetByIdAsync(realVisit.AssignedDock);
                if (dock == null)
                {
                    warnings.Add($"Dock for visit {realVisit.Id} not found in repository.");
                    continue;
                }

                var crane = dock.Resources.FirstOrDefault(r =>
                    r.ResourceType is ResourceType.STS_Crane or ResourceType.Yard_Crane);
                if (crane == null)
                {
                    warnings.Add($"No suitable crane found for Dock {dock.Id}.");
                    continue;
                }

                var storage = await _storageRepo.GetByIdAsync(new StringId<StorageArea>("SA-YARD-A-NORTH"));
                var staff = await _staffRepo.GetByIdAsync(new MecanographicNumber("0000000001"));

                if (storage == null || staff == null)
                    continue;

                ValidateAssignment(dock, crane, storage, staff, date);

                assignments.Add(new ScheduledAssignmentDto
                {
                    VesselId = s.Name,
                    StartHour = s.StartUnload,
                    EndHour = s.EndLoad,
                    ArrivalHour = s.ArrivalHour,
                    DesiredDepartureHour = desiredDeparture,
                    DelayMinutes = delayMinutes,
                    DockId = dock.Id.ToString(),
                    CraneId = crane.Id.ToString(),
                    StorageId = storage.Id.ToString(),
                    StaffIds = new List<string> { staff.Name.ToString() }
                });
            }

            var totalDelayMinutes = assignments.Sum(a => a.DelayMinutes);

            return new DailyPlanDto
            {
                Date = date,
                TotalDelayMinutes = totalDelayMinutes,
                ScheduledVessels = assignments.Count,
                Assignments = assignments,
                Warnings = warnings.ToArray()
            };
        }

        /// <summary>
        /// Computes the daily scheduling plan for a specific date using the dedicated genetic approach.
        /// This method is used by the dedicated genetic endpoint, and does not apply automatic selection.
        /// </summary>
        public async Task<DailyPlanDto> ComputeDailyGeneticAsync(DateOnly date)
        {
            var (seq, _) = await _prolog.RunGeneticAsync(date).ConfigureAwait(false);
            var allVessels = await _vesselRepo.GetAllAsync();
            var allVisits = await _vesselVisitRepo.GetAllAsync();
            var assignments = new List<ScheduledAssignmentDto>();
            var warnings = new List<string>();

            if (seq.Count == 0)
                warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");

            warnings.Add("Algorithm used: Genetic scheduling");

            foreach (var s in seq)
            {
                var desiredDeparture = s.DesiredDeparture ?? 0;
                var possibleDeparture = s.EndLoad + 1;
                var delayHours = Math.Max(0, possibleDeparture - desiredDeparture);
                var delayMinutes = checked(delayHours * 60);

                var vessel = allVessels.FirstOrDefault(v => v.Name.ToString() == s.Name);
                if (vessel == null)
                {
                    warnings.Add($"Vessel with name {s.Name} not found.");
                    continue;
                }

                var realVisit = allVisits.FirstOrDefault(v => v.VesselId.ToString() == vessel.Id.ToString());
                if (realVisit == null)
                {
                    warnings.Add($"Vessel visit for {vessel.Name} (IMO: {vessel.Id}) not found.");
                    continue;
                }

                var dock = await _dockRepo.GetByIdAsync(realVisit.AssignedDock);
                if (dock == null)
                {
                    warnings.Add($"Dock for visit {realVisit.Id} not found in repository.");
                    continue;
                }

                var crane = dock.Resources.FirstOrDefault(r =>
                    r.ResourceType is ResourceType.STS_Crane or ResourceType.Yard_Crane);
                if (crane == null)
                {
                    warnings.Add($"No suitable crane found for Dock {dock.Id}.");
                    continue;
                }

                var storage = await _storageRepo.GetByIdAsync(new StringId<StorageArea>("SA-YARD-A-NORTH"));
                var staff = await _staffRepo.GetByIdAsync(new MecanographicNumber("0000000001"));

                if (storage == null || staff == null)
                    continue;

                ValidateAssignment(dock, crane, storage, staff, date);

                assignments.Add(new ScheduledAssignmentDto
                {
                    VesselId = s.Name,
                    StartHour = s.StartUnload,
                    EndHour = s.EndLoad,
                    ArrivalHour = s.ArrivalHour,
                    DesiredDepartureHour = desiredDeparture,
                    DelayMinutes = delayMinutes,
                    DockId = dock.Id.ToString(),
                    CraneId = crane.Id.ToString(),
                    StorageId = storage.Id.ToString(),
                    StaffIds = new List<string> { staff.Name.ToString() }
                });
            }

            var totalDelayMinutes = assignments.Sum(a => a.DelayMinutes);

            return new DailyPlanDto
            {
                Date = date,
                TotalDelayMinutes = totalDelayMinutes,
                ScheduledVessels = assignments.Count,
                Assignments = assignments,
                Warnings = warnings.ToArray()
            };
        }

        private static void EnsureDockHasResource(Dock dock, Resource resource)
        {
            ArgumentNullException.ThrowIfNull(dock);
            ArgumentNullException.ThrowIfNull(resource);

            if (!dock.Resources.Any(r => r.Id.Equals(resource.Id)))
                throw new InvalidOperationException($"Dock {dock.Name} does not have resource {resource.Id}.");
        }

        private static void EnsureDockHasStorage(Dock dock, StorageArea storage)
        {
            ArgumentNullException.ThrowIfNull(dock);
            ArgumentNullException.ThrowIfNull(storage);

            if (!dock.Resources.OfType<Resource>().Any(_ => storage.Docks.Any(d => d.Id == dock.Id)))
                throw new InvalidOperationException($"Dock {dock.Name} does not have access to storage {storage.Id}.");
        }

        private static void EnsureStaffCanOperateResource(
            OperationalStaff staff,
            Resource resource,
            DateOnly date)
        {
            ArgumentNullException.ThrowIfNull(staff);
            ArgumentNullException.ThrowIfNull(resource);

            var requiredQualificationIds = resource.Qualifications.Select(q => q.Id).ToHashSet();
            var staffQualificationIds = staff.Qualifications.Select(q => q.Id).ToHashSet();

            if (!requiredQualificationIds.Overlaps(staffQualificationIds))
                throw new InvalidOperationException(
                    $"Staff {staff.Name} does not have any required qualifications to operate {resource.Id}.");

            var busy = staff.UnavailabilityWindows.Any(window =>
                date >= DateOnly.FromDateTime(window.Start) &&
                date <= DateOnly.FromDateTime(window.End)
            );

            if (busy)
                throw new InvalidOperationException(
                    $"Staff {staff.Name} is not available on {date:yyyy-MM-dd}.");
        }

        private static void ValidateAssignment(
            Dock dock,
            Resource crane,
            StorageArea storage,
            OperationalStaff staff,
            DateOnly date)
        {
            EnsureDockHasResource(dock, crane);
            EnsureDockHasStorage(dock, storage);
            EnsureStaffCanOperateResource(staff, crane, date);
        }

        /// <summary>
        /// Computes a dock rebalancing proposal for a specific date (US 4.3.3).
        /// The adapter handles JSON deserialization into <see cref="RebalanceResultDto"/>.
        /// </summary>
        public async Task<RebalanceResultDto> ComputeRebalanceDocksProposalAsync(DateOnly date)
        {
            var result = await _prolog.RunRebalanceAsync(date).ConfigureAwait(false);

            if (result.PerformanceReport.EfficiencyGainPercent < 0)
                result.PerformanceReport.Status = "Warning: Rebalancing did not find a more efficient distribution.";

            return result;
        }
    }
}
