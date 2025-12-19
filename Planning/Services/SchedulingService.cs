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

        /// <summary>
        /// Initializes a new instance of <see cref="SchedulingService"/>.
        /// </summary>
        /// <param name="prolog">Prolog scheduler adapter.</param>
        /// <param name="storageRepo">Storage area repository.</param>
        /// <param name="staffRepo">Operational staff repository.</param>
        /// <param name="dockRepo">Dock repository.</param>
        /// <param name="vesselVisitRepo">Vessel Visit repository.</param>
        /// <param name="vesselRepo">Vessel repository.</param>
        /// <exception cref="ArgumentNullException">Thrown if <paramref name="prolog"/> is null.</exception>
        public SchedulingService(
            IPrologSchedulerAdapter prolog,
            IStorageAreaRepository storageRepo,
            IOperationalStaffRepository staffRepo,
            IDockRepository dockRepo,
            IVesselVisitRepository vesselVisitRepo,
            IVesselRepository vesselRepo)
        {
            _prolog = prolog ?? throw new ArgumentNullException(nameof(prolog));
            _storageRepo = storageRepo;
            _staffRepo = staffRepo;
            _dockRepo = dockRepo;
            _vesselVisitRepo = vesselVisitRepo;
            _vesselRepo = vesselRepo;
        }

        /// <summary>
        /// Computes the daily plan for the specified date, determining vessel assignments, delays, and warnings.
        /// The method uses different scheduling algorithms based on the number of vessel visits (less than or greater than 10).
        /// </summary>
        /// <param name="date">The date for which to compute the daily schedule.</param>
        /// <returns>A <see cref="DailyPlanDto"/> containing the scheduled assignments, total delays, and any warnings.</returns>
        public async Task<DailyPlanDto> ComputeDailyAsync(DateOnly date)
        {
            // List to store warnings related to the scheduling process
            var warnings = new List<string>();

            // List to store the scheduled assignments for the day
            var assignments = new List<ScheduledAssignmentDto>();

            // Fetch all vessel visits from the repository
            var allVisits = await _vesselVisitRepo.GetAllAsync();

            // Convert DateOnly to DateTime (start of the day)
            var startOfDay = date.ToDateTime(TimeOnly.MinValue);

            // Filter visits based on the specified date (only visits with ETA after the start of the day)
            var filteredVisits = allVisits.Where(v => v.ETA >= startOfDay).ToList();

            // If there are 10 or more visits, use the Multiple Resources algorithm
            if (filteredVisits.Count >= 10)
            {
                // Add a warning specifying which algorithm is being used
                warnings.Add("Algorithm used: Multiple resources (Cranes and Staffs) to plan and schedule");

                // Call Prolog to get the sequence of vessel visits using the multiple resources algorithm
                var (multipleSeq, _) = await _prolog.RunAlgorithmMultipleResourcesAsync(date).ConfigureAwait(false);

                // Process the sequence and generate assignments for each vessel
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
            else
            {
                // If there are fewer than 10 visits, use the Brute Force algorithm
                var (seq, _) = await _prolog.RunAsync(date).ConfigureAwait(false);
                var allVessels = await _vesselRepo.GetAllAsync();

                // Add a warning specifying the Brute Force algorithm
                warnings.Add("Algorithm used: Evaluates all possible sequences - Brute Force");

                // Process each vessel in the sequence for fewer than 10 visits
                foreach (var s in seq)
                {
                    var desiredDeparture = s.DesiredDeparture ?? 0;
                    var possibleDeparture = s.EndLoad + 1; // After load finishes, the vessel can depart next hour
                    var delayHours = Math.Max(0, possibleDeparture - desiredDeparture);
                    var delayMinutes = checked(delayHours * 60);

                    // Await the async repository calls for dock, crane, storage, and staff details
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

                    // Skip assignment if any required resources are missing
                    if (storage == null || staff == null) continue;

                    // Validate the assignment (ensure all resources are available)
                    ValidateAssignment(dock, crane, storage, staff, date);

                    // Add the assignment to the list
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
            }

            // Aggregate total delay (in minutes) by summing up the delays for all assignments
            var totalDelayMinutes = assignments.Sum(a => a.DelayMinutes);

            // Return the final result as a DailyPlanDto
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
            var assignments = new List<ScheduledAssignmentDto>();
            var warnings = new List<string>();

            if (seq.Count == 0)
            {
                warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");
            }

            // Use heuristics algorithm 
            warnings.Add("Algorithm used: Heuristics algorithm - Apparent Tardiness Cost (ATC)");

            foreach (var s in seq)
            {
                // All values are in HOURS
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

                if (storage == null || staff == null) continue;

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

            // Aggregate total delay (in minutes)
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
            var assignments = new List<ScheduledAssignmentDto>();
            var warnings = new List<string>();

            if (seq.Count == 0)
            {
                warnings.Add($"No vessel visits scheduled on or after {date:yyyy-MM-dd}.");
            }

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

                var storage = await _storageRepo.GetByIdAsync(new StringId<StorageArea>("SA-YARD-A-NORTH"));
                var staff = await _staffRepo.GetByIdAsync(new MecanographicNumber("0000000001"));

                if (storage == null || staff == null) continue;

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