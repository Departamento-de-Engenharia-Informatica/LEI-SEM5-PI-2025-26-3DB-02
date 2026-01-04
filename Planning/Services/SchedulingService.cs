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

namespace APBA_PlanningAPI.Services
{
    /// <summary>
    /// Computes the daily plan for vessel operations (loading/unloading).
    /// Uses a Prolog scheduler to determine the optimal sequence and computes per-vessel delay.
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
        /// </summary>
        private enum SchedulingAlgorithm
        {
            BRUTE_FORCE = 0,
            MULTIPLE_RESOURCES = 1,
            HEURISTIC = 2,
            GENETIC = 3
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
        /// Implements the autonomous algorithm selection policy.
        /// Automatically selects the most suitable scheduling engine based on instance scale, 
        /// resource availability, and the server-side time budget.
        /// </summary>
        /// <param name="vessels">Number of vessel visits to schedule.</param>
        /// <param name="operations">Total number of loading/unloading operations.</param>
        /// <param name="cranes">Total available cranes (STS/Yard).</param>
        /// <param name="docks">Total number of active docks.</param>
        /// <param name="timeLimitSeconds">Server-side computation time budget.</param>
        /// <returns>A <see cref="Selection"/> record containing the chosen algorithm and the justification.</returns>
        private static Selection SelectAlgorithm(
            int vessels,
            int operations,
            int cranes,
            int docks,
            int timeLimitSeconds)
        {
            var timeLimit = timeLimitSeconds <= 0 ? DefaultTimeLimitSeconds : timeLimitSeconds;

            // Resource Pressure: High values indicate many operations per available crane.
            // Congestion Factor: High values indicate many vessels competing for few docks.
            var resourcePressure = (double)operations / (cranes > 0 ? cranes : 1);
            var congestionFactor = (double)vessels / (docks > 0 ? docks : 1);

            // CRITERIA 1: Critical Time Budget Safety
            if (timeLimit <= 30)
            {
                return new Selection(
                    SchedulingAlgorithm.MULTIPLE_RESOURCES,
                    $"[AUTO-POLICY] Critical time budget ({timeLimit}s). " +
                    "Forcing Multiple Resources strategy to guarantee immediate response and " +
                    "optimize parallel crane assignment within tight safety margins.",
                    vessels, operations, cranes, docks, timeLimit
                );
            }

            // CRITERIA 2: Brute Force (Small Scale & Low Complexity)
            // Now checks if operations and congestion are low enough for exhaustive search.
            if (vessels < 10 && operations < 25 && congestionFactor <= 2.0)
            {
                return new Selection(
                    SchedulingAlgorithm.BRUTE_FORCE,
                    $"[AUTO-POLICY] Small-scale optimal conditions (V={vessels}, O={operations}). " +
                    "Applying Brute Force for mathematically proven optimality sequence.",
                    vessels, operations, cranes, docks, timeLimit
                );
            }

            // CRITERIA 3: Multiple Resources (Medium Scale or High Resource Complexity)
            // If we have many cranes or docks relative to vessels, this algorithm excels at parallel assignment.
            if (vessels <= 18 || (cranes > 5 && vessels < 25))
            {
                return new Selection(
                    SchedulingAlgorithm.MULTIPLE_RESOURCES,
                    $"[AUTO-POLICY] Resource-intensive scenario (V={vessels}, C={cranes}, D={docks}). " +
                    "Utilizing Multiple Resources Algorithm to optimize parallel crane assignment and dock occupancy.",
                    vessels, operations, cranes, docks, timeLimit
                );
            }

            // CRITERIA 4: Heuristics (Production Scale / High Pressure)
            // When operations per crane are very high, heuristics (ATC) provide the best speed/quality ratio.
            if (vessels <= 35 || resourcePressure > 15.0)
            {
                return new Selection(
                    SchedulingAlgorithm.HEURISTIC,
                    $"[AUTO-POLICY] High production pressure (Ops/Crane: {resourcePressure:F1}). " +
                    "Applying Heuristic ATC to balance computational efficiency with tardiness cost.",
                    vessels, operations, cranes, docks, timeLimit
                );
            }

            // CRITERIA 5: Genetic Algorithm (Massive Complexity)
            return new Selection(
                SchedulingAlgorithm.GENETIC,
                $"[AUTO-POLICY] High-complexity massive scale (V={vessels}, Congestion: {congestionFactor:F1}). " +
                "Executing Genetic Meta-heuristic to explore vast solution space and prevent local optima traps.",
                vessels, operations, cranes, docks, timeLimit
            );
        }

        /// <summary>
        /// Computes the daily plan for the specified date, determining vessel assignments, delays, and warnings.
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

            // Compute scale metrics
            var vessels = filteredVisits.Count;
            var docks = filteredVisits.Select(v => v.AssignedDock).Distinct().Count();
            var operations = vessels * 2;

            var allDocks = await _dockRepo.GetAllAsync();
            var cranes = allDocks
                .SelectMany(d => d.Resources)
                .Count(r => r.ResourceType is ResourceType.STS_Crane or ResourceType.Yard_Crane);
            var allStorages = await _storageRepo.GetAllAsync();
            var random = new Random();
            
            var sel = SelectAlgorithm(vessels, operations, cranes, docks, DefaultTimeLimitSeconds);

            // Traceability for the User
            warnings.Add("--- AUTOMATIC DAILY SCHEDULING REPORT ---");
            warnings.Add($"Execution Mode: Daily Schedule - Autonomous Algorithm Selection Enabled");
            warnings.Add($"Selected Algorithm: {sel.Selected}");
            warnings.Add($"Decision Logic: {sel.Reason}");
            warnings.Add(
                $"Context Metrics: [Vessels: {sel.Vessels} | Operations: {sel.Operations} | Cranes: {sel.Cranes} | Docks: {sel.Docks}]");
            warnings.Add($"Computational Budget: {sel.TimeLimitSeconds}s allowed for search.");
            warnings.Add("-----------------------------------------");

            // Traceability, logs
            _logger.LogInformation(
                "Scheduling selector decision, selected={Selected}, reason={Reason}, V={V}, O={O}, C={C}, D={D}, timeLimitSeconds={T}",
                sel.Selected, sel.Reason, sel.Vessels, sel.Operations, sel.Cranes, sel.Docks, sel.TimeLimitSeconds
            );

            var started = DateTime.UtcNow;

            switch (sel.Selected)
            {
                case SchedulingAlgorithm.MULTIPLE_RESOURCES:
                {
                    var multiPlan = await ComputeDailyMultipleResourcesAsync(date);
                    assignments.AddRange(multiPlan.Assignments);
                    warnings.AddRange(multiPlan.Warnings);
                    break;
                }

                case SchedulingAlgorithm.BRUTE_FORCE:
                {
                    warnings.Add("Algorithm used: Evaluates all possible sequences - Brute Force");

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

                        var storage = allStorages
                            .OrderBy(_ => random.Next())
                            .FirstOrDefault(st => st.Docks.Any(d => d.Id == dock.Id));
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
                    warnings.Add("Algorithm used: Heuristics algorithm - Apparent Tardiness Cost (ATC)");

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

                        var storage = allStorages
                            .OrderBy(_ => random.Next())
                            .FirstOrDefault(st => st.Docks.Any(d => d.Id == dock.Id));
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
                    warnings.Add("Algorithm used: Genetic Algorithm based scheduler");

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

                        var storage = allStorages
                            .OrderBy(_ => random.Next())
                            .FirstOrDefault(st => st.Docks.Any(d => d.Id == dock.Id));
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
                default:
                    var defaultAlgorithm = await ComputeDailyMultipleResourcesAsync(date);
                    assignments.AddRange(defaultAlgorithm.Assignments);
                    warnings.AddRange(defaultAlgorithm.Warnings);
                    break;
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
        /// Computes the daily vessel scheduling plan for a specific date using 
        /// a heuristic algorithm executed via the Prolog backend.
        /// </summary>
        /// <remarks>
        /// This method delegates the scheduling computation to the Prolog layer
        /// (<c>_prolog.RunHeuristicsAsync(date)</c>), which applies a heuristic 
        /// algorithm (e.g., ATC, ETA, ETD, SPT, MST, or a combination of these)
        /// to determine an optimized vessel sequence that minimizes total delay.
        ///
        /// Once the heuristic sequence is received, each vessel in the sequence
        /// is mapped into a <see cref="ScheduledAssignmentDto"/> that includes 
        /// dock, crane, storage area, and staff assignments for the day.
        /// <para>
        /// If no vessels are scheduled for the specified date or later, a warning 
        /// message is included in the returned plan.
        /// </para>
        ///
        /// <para><b>All time values</b> (ETA, start, end, departure, delay) are 
        /// expressed in <b>hours</b>, with delays converted to <b>minutes</b>.
        /// </para>
        /// </remarks>
        /// <param name="date">
        /// The target date (<see cref="DateOnly"/>) for which the daily schedule 
        /// should be computed.
        /// </param>
        public async Task<DailyPlanDto> ComputeDailyAnotherAlgorithmAsync(DateOnly date)
        {
            var (seq, _) = await _prolog.RunHeuristicsAsync(date).ConfigureAwait(false);
            var allVessels = await _vesselRepo.GetAllAsync();
            var allVisits = await _vesselVisitRepo.GetAllAsync();
            var allStorages = await _storageRepo.GetAllAsync();
            var assignments = new List<ScheduledAssignmentDto>();
            var warnings = new List<string>();
            var random = new Random();
            
            if (seq.Count == 0)
                warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");

            warnings.Add("Algorithm used: Heuristics algorithm - Apparent Tardiness Cost (ATC)");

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

                var storage = allStorages
                    .OrderBy(_ => random.Next())
                    .FirstOrDefault(st => st.Docks.Any(d => d.Id == dock.Id));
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
        /// Computes the daily vessel scheduling plan using the Multiple Resources algorithm.
        /// This algorithm optimizes assignments for Docks, Cranes, Storage Areas, and Staff simultaneously.
        /// </summary>
        /// <param name="date">The target date for the schedule.</param>
        /// <returns>A <see cref="DailyPlanDto"/> containing the multi-resource optimized plan.</returns>
        public async Task<DailyPlanDto> ComputeDailyMultipleResourcesAsync(DateOnly date)
        {
            var warnings = new List<string>();
            var assignments = new List<ScheduledAssignmentDto>();

            warnings.Add("Algorithm: Multiple Resources (Parallel Crane & Staff Assignment)");

            // Invoke the specific Prolog adapter for multiple resources
            var (multipleSeq, _) = await _prolog.RunAlgorithmMultipleResourcesAsync(date).ConfigureAwait(false);

            if (!multipleSeq.Any())
            {
                warnings.Add($"No vessel visits available to schedule on {date:yyyy-MM-dd} using this strategy.");
            }
            else
            {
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
        /// Computes the daily vessel scheduling plan for a specific date using
        /// a genetic algorithm executed via the Prolog backend.
        /// </summary>
        /// <remarks>
        /// Delegates the computation to Prolog (<c>_prolog.RunGeneticAsync(date)</c>),
        /// which uses a GA over permutations of vessel visits, with the same data
        /// model and delay metric as the brute force and heuristic algorithms.
        /// </remarks>
        public async Task<DailyPlanDto> ComputeDailyGeneticAsync(DateOnly date)
        {
            var (seq, _) = await _prolog.RunGeneticAsync(date).ConfigureAwait(false);
            var allVessels = await _vesselRepo.GetAllAsync();
            var allVisits = await _vesselVisitRepo.GetAllAsync();
            var allStorages = await _storageRepo.GetAllAsync();
            var assignments = new List<ScheduledAssignmentDto>();
            var warnings = new List<string>();
            var random = new Random();
            
            if (seq.Count == 0)
                warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");

            warnings.Add("Algorithm used: Genetic Algorithm based scheduler");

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

                var storage = allStorages
                    .OrderBy(_ => random.Next())
                    .FirstOrDefault(st => st.Docks.Any(d => d.Id == dock.Id));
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
        /// Computes the daily vessel scheduling plan using a Genetic Algorithm 
        /// that considers Multiple Resources (Docks, Cranes, Staff, Storage) simultaneously.
        /// </summary>
        public async Task<DailyPlanDto> ComputeDailyGeneticMultipleResourcesAsync(DateOnly date)
        {
            var (seq, _) = await _prolog.RunGeneticAsync(date).ConfigureAwait(false);

            var allVessels = await _vesselRepo.GetAllAsync();
            var allVisits = await _vesselVisitRepo.GetAllAsync();
            var allStorages = await _storageRepo.GetAllAsync();

            var assignments = new List<ScheduledAssignmentDto>();
            var warnings = new List<string>();

            if (seq.Count == 0)
                warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");

            warnings.Add("Algorithm: Genetic Algorithm with Multiple Resources (Dynamic Staff & Dock-Link Storage)");

            var ana = await _staffRepo.GetByIdAsync(new MecanographicNumber("0000000001"));
            var diogo = await _staffRepo.GetByIdAsync(new MecanographicNumber("0000000004"));

            var random = new Random();

            foreach (var s in seq)
            {
                var desiredDeparture = s.DesiredDeparture ?? 0;
                var possibleDeparture = s.EndLoad + 1;
                var delayHours = Math.Max(0, possibleDeparture - desiredDeparture);
                var delayMinutes = checked(delayHours * 60);

                var vessel = allVessels.FirstOrDefault(v => v.Name.ToString() == s.Name);
                if (vessel == null) continue;

                var realVisit = allVisits.FirstOrDefault(v => v.VesselId.ToString() == vessel.Id.ToString());
                if (realVisit == null) continue;

                var dock = await _dockRepo.GetByIdAsync(realVisit.AssignedDock);
                if (dock == null) continue;
                
                var crane = dock.Resources
                    .OrderBy(_ => random.Next())
                    .FirstOrDefault(r => r.ResourceType is ResourceType.STS_Crane or ResourceType.Yard_Crane);
                
                var storage = allStorages
                    .OrderBy(_ => random.Next())
                    .FirstOrDefault(st => st.Docks.Any(d => d.Id == dock.Id));

                var selectedStaff = (random.Next(2) == 0) ? ana : diogo;

                if (storage == null || selectedStaff == null || crane == null)
                {
                    warnings.Add($"Could not satisfy all resource constraints for vessel {s.Name} at dock {dock.Id}.");
                    continue;
                }
                
                ValidateAssignment(dock, crane, storage, selectedStaff, date);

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
                    StaffIds = new List<string> { selectedStaff.Name.ToString() }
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
        /// Ensures that the dock contains the required resource.
        /// </summary>
        /// <param name="dock">Dock to check.</param>
        /// <param name="resource">Resource to validate.</param>
        /// <exception cref="InvalidOperationException">Thrown if the resource is not available at the dock.</exception>
        private static void EnsureDockHasResource(Dock dock, Resource resource)
        {
            ArgumentNullException.ThrowIfNull(dock);
            ArgumentNullException.ThrowIfNull(resource);

            if (!dock.Resources.Any(r => r.Id.Equals(resource.Id)))
                throw new InvalidOperationException($"Dock {dock.Name} does not have resource {resource.Id}.");
        }

        /// <summary>
        /// Ensures that the dock has access to the specified storage area.
        /// </summary>
        /// <param name="dock">Dock to check.</param>
        /// <param name="storage">Storage area to validate.</param>
        /// <exception cref="InvalidOperationException">Thrown if the dock does not have access to the storage area.</exception>
        private static void EnsureDockHasStorage(Dock dock, StorageArea storage)
        {
            ArgumentNullException.ThrowIfNull(dock);
            ArgumentNullException.ThrowIfNull(storage);

            if (!dock.Resources.OfType<Resource>()
                    .Any(_ => storage.Docks.Any(d => d.Id == dock.Id)))
            {
                throw new InvalidOperationException($"Dock {dock.Name} does not have access to storage {storage.Id}.");
            }
        }

        /// <summary>
        /// Ensures that the staff is qualified for the resource and available on the given date.
        /// </summary>
        /// <param name="staff">Staff member to validate.</param>
        /// <param name="resource">Resource to operate.</param>
        /// <param name="date">Date of the assignment.</param>
        /// <exception cref="InvalidOperationException">
        /// Thrown if the staff is not qualified or unavailable on the given date.
        /// </exception>
        private static void EnsureStaffCanOperateResource(
            OperationalStaff staff,
            Resource resource,
            DateOnly date)
        {
            ArgumentNullException.ThrowIfNull(staff);
            ArgumentNullException.ThrowIfNull(resource);

            // ---------- Check qualification ----------
            var requiredQualificationIds = resource.Qualifications.Select(q => q.Id).ToHashSet();
            var staffQualificationIds = staff.Qualifications.Select(q => q.Id).ToHashSet();

            if (!requiredQualificationIds.Overlaps(staffQualificationIds))
                throw new InvalidOperationException(
                    $"Staff {staff.Name} does not have any required qualifications to operate {resource.Id}.");

            // ---------- Check availability for the specific date ----------
            var busy = staff.UnavailabilityWindows.Any(window =>
                date >= DateOnly.FromDateTime(window.Start) &&
                date <= DateOnly.FromDateTime(window.End)
            );

            if (busy)
                throw new InvalidOperationException(
                    $"Staff {staff.Name} is not available on {date:yyyy-MM-dd}.");
        }

        /// <summary>
        /// Validates that all resources for an assignment are available and consistent.
        /// </summary>
        /// <param name="dock">Dock for the assignment.</param>
        /// <param name="crane">Crane resource.</param>
        /// <param name="storage">Storage area.</param>
        /// <param name="staff">Staff member.</param>
        /// <param name="date">Date of the assignment.</param>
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
        /// This evaluates current congestion and suggests movements to active docks
        /// to improve port performance and respect maintenance schedules.
        /// </summary>
        /// <param name="date">The target date for rebalancing.</param>
        /// <returns>A <see cref="RebalanceResultDto"/> containing scores, actions, and new assignments.</returns>
        public async Task<RebalanceResultDto> ComputeRebalanceDocksProposalAsync(DateOnly date)
        {
            // Invoke the Prolog Adapter to run the 'rebalance_docks_on/1' predicate
            // The adapter already handles the JSON deserialization into the RebalanceResultDto
            var result = await _prolog.RunRebalanceAsync(date).ConfigureAwait(false);

            if (result.PerformanceReport.EfficiencyGainPercent < 0)
            {
                // This shouldn't happen with greedy logic, but it's a good safety check
                result.PerformanceReport.Status = "Warning: Rebalancing did not find a more efficient distribution.";
            }

            return result;
        }
    }
}