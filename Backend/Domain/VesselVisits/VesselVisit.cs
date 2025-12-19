using System.Globalization;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits
{
    /// <summary>
    /// Represents a vessel visit to the port.
    /// This aggregate root tracks schedule, assigned dock, crew information,
    /// cargo manifests, and the current approval status.
    /// </summary>
    public sealed class VesselVisit : IAggregateRoot<StringId<VesselVisit>>
    {
        /// <summary>
        /// Unique identifier for the vessel visit.
        /// </summary>
        public StringId<VesselVisit> Id { get; private set; }

        /// <summary>
        /// Estimated Time of Arrival (ETA) for the vessel.
        /// </summary>
        public DateTime ETA { get; private set; }

        /// <summary>
        /// Estimated Time of Departure (ETD) for the vessel.
        /// </summary>
        public DateTime ETD { get; private set; }
        
        /// <summary>
        /// Planned duration for unloading operations. Remains <c>null</c> until defined during the planning phase.
        /// </summary>
        public TimeSpan? UnloadingTime { get; private set; }

        /// <summary>
        /// Planned duration for loading operations. Remains <c>null</c> until defined during the planning phase.
        /// </summary>
        public TimeSpan? LoadingTime { get; private set; }

        /// <summary>
        /// Optional justification text (used when rejected or cancelled).
        /// </summary>
        public string? Justification { get; private set; }

        /// <summary>
        /// Current operational status of the visit.
        /// </summary>
        public Status Status { get; private set; }

        /// <summary>
        /// The dock assigned to this visit.
        /// </summary>
        public StringId<Dock> AssignedDock { get; private set; }

        /// <summary>
        /// The ID of the Shipping Agent Representative which submits this Vessel Visit
        /// </summary>
        public CitizenId Representative { get; private set; }

        /// <summary>
        /// Vessel associated with this visit
        /// </summary>
        public Imo VesselId { get; private set; }

        /// <summary>
        /// Crew information associated with this visit.
        /// </summary>
        public CrewInformation? CrewInformation { get; private set; }

        /// <summary>
        /// List of cargo manifests declared for this visit.
        /// </summary>
        public List<CargoManifest> CargoManifests { get; private set; } = new();

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisit"/> class with the given schedule,
        /// assigned dock, vessel reference, representative, and optional metadata.
        /// By default, the visit starts in <see cref="Status.InProgress"/> state.
        /// </summary>
        /// <param name="id">Unique identifier for the vessel visit.</param>
        /// <param name="eta">Estimated Time of Arrival (ETA) provided by the schedule request.</param>
        /// <param name="etd">Estimated Time of Departure (ETD), must be later than the ETA.</param>
        /// <param name="assignedDock">Dock assigned to this vessel visit.</param>
        /// <param name="representative">Identifier of the Shipping Agent representative submitting this visit.</param>
        /// <param name="vesselId">Identifier of the vessel associated with this visit.</param>
        /// <param name="crewInfo">Optional crew information attached to this vessel visit.</param>
        /// <param name="cargoManifests"> Optional list of cargo manifests. If provided, each item must be valid, and dangerous cargo will trigger a security check. </param>
        /// <param name="unloadingTime"> Optional planned unloading duration. Must be non-negative if provided. </param>
        /// <param name="loadingTime"> Optional planned loading duration. Must be non-negative if provided. </param>
        /// <exception cref="ArgumentNullException"> Thrown when required arguments are <c>null</c>, such as <paramref name="id"/>, <paramref name="assignedDock"/>, <paramref name="representative"/> or <paramref name="vesselId"/>. </exception>
        /// <exception cref="ArgumentException"> Thrown when ETD is earlier than ETA or when invalid planned times are supplied. </exception>
        public VesselVisit(
            StringId<VesselVisit> id,
            DateTime eta,
            DateTime etd,
            StringId<Dock> assignedDock,
            CitizenId representative,
            Imo vesselId,
            CrewInformation? crewInfo = null,
            List<CargoManifest>? cargoManifests = null,
            TimeSpan? unloadingTime = null,
            TimeSpan? loadingTime = null)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            SetSchedule(eta, etd);
            AssignedDock = assignedDock ?? throw new ArgumentNullException(nameof(assignedDock));
            Representative = representative ?? throw new ArgumentNullException(nameof(representative));
            VesselId = vesselId ?? throw new ArgumentNullException(nameof(vesselId));
            CrewInformation = crewInfo;
            CargoManifests = cargoManifests ?? new List<CargoManifest>();
            Status = Status.InProgress;

            EnsureCrewConsistency();
            EnsureStateInvariants();

            if (unloadingTime.HasValue || loadingTime.HasValue)
                SetPlannedHandlingTimes(unloadingTime, loadingTime);
        }

        /// <summary>
        /// Empty constructor for Entity Framework Core.
        /// </summary>
        private VesselVisit()
        {
        }

        /// <summary>
        /// Sets the visit schedule, validating ETA and ETD order.
        /// </summary>
        private void SetSchedule(DateTime eta, DateTime etd)
        {
            if (etd <= eta)
                throw new ArgumentException("ETD cannot be earlier than ETA.", nameof(etd));
            ETA = eta;
            ETD = etd;
        }

        /// <summary>
        /// Adds a new cargo manifest or replaces an existing one with the same ID.
        /// Ensures security policy if dangerous cargo is detected.
        /// </summary>
        public void AddOrReplaceManifest(CargoManifest manifest)
        {
            ArgumentNullException.ThrowIfNull(manifest);

            var idx = CargoManifests.FindIndex(m => m.Id == manifest.Id);
            if (idx >= 0)
                CargoManifests[idx] = manifest;
            else
                CargoManifests.Add(manifest);

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>
        /// Removes a cargo manifest by its identifier.
        /// </summary>
        public void RemoveManifest(StringId<CargoManifest> manifestId)
            => CargoManifests.RemoveAll(m => m.Id == manifestId);

        /// <summary>
        /// Replaces all cargo manifests with a new list.
        /// Validates duplicates and null entries.
        /// </summary>
        public void ReplaceManifests(IEnumerable<CargoManifest> manifests)
        {
            ArgumentNullException.ThrowIfNull(manifests);

            var list = manifests.ToList();
            if (list.Any(m => m is null))
                throw new ArgumentException("CargoManifests cannot contain nulls.", nameof(manifests));
            if (list.GroupBy(m => m.Id).Any(g => g.Count() > 1))
                throw new ArgumentException("Duplicate CargoManifest IDs are not allowed.", nameof(manifests));

            CargoManifests.Clear();
            CargoManifests.AddRange(list);

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>
        /// Reassigns the dock for an already approved visit (US 4.3.3 Rebalancing).
        /// </summary>
        public void ReassignDock(StringId<Dock> newDockId)
        {
            if (Status != Status.Approved)
                throw new InvalidOperationException("Only APPROVED visits can be reassigned during rebalancing.");

            AssignedDock = newDockId ?? throw new ArgumentNullException(nameof(newDockId));
        }
        
        /// <summary>
        /// Checks if any cargo manifest contains dangerous or hazardous cargo.
        /// </summary>
        private bool HasDangerousCargo()
            => CargoManifests.Any(m => m.IsDangerousOrHazardous());

        /// <summary>
        /// Submits the vessel visit for approval.
        /// Only allowed if current status is IN_PROGRESS.
        /// </summary>
        public void Submit()
        {
            if (Status != Status.InProgress)
                throw new InvalidOperationException("Only IN_PROGRESS visits can be submitted.");

            ValidateBeforeSubmit();
            Status = Status.Submitted;
            Justification = null;
        }

        /// <summary>
        /// Approves the vessel visit and assigns it to a dock.
        /// </summary>
        public void Approve(StringId<Dock> dockId)
        {
            if (Status != Status.Submitted)
                throw new InvalidOperationException("Only SUBMITTED visits can be approved.");

            AssignedDock = dockId ?? throw new ArgumentNullException(nameof(dockId));
            Status = Status.Approved;
            EnsureStateInvariants();
        }

        /// <summary>
        /// Rejects the vessel visit with a justification.
        /// </summary>
        public void Reject(string justification)
        {
            if (Status != Status.Submitted)
                throw new InvalidOperationException("Only SUBMITTED visits can be rejected.");
            if (string.IsNullOrWhiteSpace(justification))
                throw new ArgumentException("Rejection justification is required.", nameof(justification));

            AssignedDock = null;
            Justification = justification.Trim();
            Status = Status.Rejected;
            EnsureStateInvariants();
        }

        /// <summary>
        /// Cancels the vessel visit with an optional reason.
        /// </summary>
        public void Cancel(string? reason = null)
        {
            if (Status != Status.InProgress && Status != Status.Submitted)
                throw new InvalidOperationException("Only IN_PROGRESS or SUBMITTED visits can be cancelled.");

            AssignedDock = null;
            Status = Status.Cancelled;
            Justification = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
        }

        /// <summary>
        /// Validates mandatory rules before submitting a visit.
        /// Ensures at least one cargo manifest is provided and security policies are met.
        /// </summary>
        private void ValidateBeforeSubmit()
        {
            if (CargoManifests.Count == 0)
                throw new InvalidOperationException("At least one cargo manifest is required to submit.");

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>
        /// Ensures that the vessel visit state matches business invariants.
        /// Throws exceptions if the state is inconsistent.
        /// </summary>
        private void EnsureStateInvariants()
        {
            switch (Status)
            {
                case Status.Approved when AssignedDock is null:
                    throw new InvalidOperationException("Approved visit must have an assigned dock.");

                case Status.Approved:
                    break;

                case Status.Rejected when string.IsNullOrWhiteSpace(Justification):
                    throw new InvalidOperationException("Rejected visit must have a justification.");

                case Status.Rejected:
                case Status.InProgress:
                case Status.Submitted:
                case Status.Cancelled:
                    break;

                default:
                    throw new ArgumentOutOfRangeException(nameof(Status), Status, "Unknown status value.");
            }
        }

        /// <summary>
        /// Validates crew-related invariants for this vessel visit.
        /// </summary>
        /// <remarks>
        /// Ensures that the declared crew count matches the actual number of crew members
        /// provided, and enforces security requirements when dangerous cargo is present.
        /// If <see cref="CrewInformation"/> is null, no validation is performed.
        /// </remarks>
        /// <exception cref="InvalidOperationException">
        /// Thrown when <c>CrewMembersNumber</c> does not equal the number of items in
        /// <c>CrewMembers</c>.
        /// </exception>
        private void EnsureCrewConsistency()
        {
            if (CrewInformation is null) return;

            var declared = CrewInformation.CrewMembersNumber;
            var actual = CrewInformation.CrewMembers?.Count ?? 0;

            if (declared != actual)
                throw new InvalidOperationException(
                    $"CrewMembersNumber ({declared}) must match actual crew list count ({actual}).");

            if (HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>
        /// Returns a human-readable summary of the vessel visit.
        /// </summary>
        public override string ToString()
        {
            var crewCount = CrewInformation?.CrewMembers.Count ?? 0;
            return $"{Id.AsString()} [{Status}] ETA {ETA:yyyy-MM-dd HH:mm} ETD {ETD:yyyy-MM-dd HH:mm} " +
                   $"Dock={(AssignedDock?.AsString() ?? "-")} VesselId={VesselId.AsString()} " +
                   $"Unload={(UnloadingTime?.TotalMinutes.ToString(CultureInfo.InvariantCulture) ?? "-")}m " +
                   $"Load={(LoadingTime?.TotalMinutes.ToString(CultureInfo.InvariantCulture) ?? "-")}m " +
                   $"Manifests={CargoManifests.Count} Crew={crewCount}";
        }
        
        /// <summary>
        /// Updates mutable fields of the visit while it is still editable (IN_PROGRESS).
        /// This method never changes the ID nor the Status. Invariants/validations are preserved.
        /// </summary>
        /// <param name="newEta">New ETA (optional).</param>
        /// <param name="newEtd">New ETD (optional).</param>
        /// <param name="newCrewInfo">New crew information (optional).</param>
        /// <param name="replaceManifests">Full replacement set of manifests (optional).</param>
        /// <exception cref="InvalidOperationException">Thrown if the visit is not IN_PROGRESS.</exception>
        public void UpdateInProgress(
            DateTime? newEta = null,
            DateTime? newEtd = null,
            CrewInformation? newCrewInfo = null,
            IEnumerable<CargoManifest>? replaceManifests = null)
        {
            if (Status != Status.InProgress)
                throw new InvalidOperationException("Only IN_PROGRESS visits can be edited.");

            // Schedule (validates ETA/ETD ordering via SetSchedule)
            var eta = newEta ?? ETA;
            var etd = newEtd ?? ETD;
            SetSchedule(eta, etd);

            // Crew
            if (newCrewInfo is not null)
                CrewInformation = newCrewInfo;

            // Manifests
            if (replaceManifests is not null)
                ReplaceManifests(replaceManifests);

            // Re-validate aggregate invariants after changes
            EnsureCrewConsistency();
            EnsureStateInvariants();
        }

        /// <summary>
        /// Sets the planned durations for unloading and loading operations.
        /// Both parameters are optional. If provided, durations must be non-negative.
        /// </summary>
        /// <param name="unloading">Planned unloading duration or <c>null</c> to keep current value.</param>
        /// <param name="loading">Planned loading duration or <c>null</c> to keep current value.</param>
        /// <exception cref="ArgumentOutOfRangeException">
        /// Thrown if any provided duration is negative.
        /// </exception>
        public void SetPlannedHandlingTimes(TimeSpan? unloading, TimeSpan? loading)
        {
            if (unloading.HasValue && unloading.Value < TimeSpan.Zero)
                throw new ArgumentOutOfRangeException(nameof(unloading), "UnloadingTime must be >= 0.");
            if (loading.HasValue && loading.Value < TimeSpan.Zero)
                throw new ArgumentOutOfRangeException(nameof(loading), "LoadingTime must be >= 0.");

            UnloadingTime = unloading ?? UnloadingTime;
            LoadingTime   = loading   ?? LoadingTime;
        }
    }
}