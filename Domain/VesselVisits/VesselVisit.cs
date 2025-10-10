using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Vessel Visit aggregate root.
    /// - Identified by a strong-typed string ID.
    /// - Tracks ETA/ETD, status, requirements, crew and manifests.
    /// - May reference a Dock when APPROVED.
    /// </summary>
    public sealed class VesselVisit : IAggregateRoot<StringId<VesselVisit>>
    {
        /// <summary>Aggregate identifier.</summary>
        public StringId<VesselVisit> Id { get; private set; }

        /// <summary>Estimated Time of Arrival.</summary>
        public DateTime ETA { get; private set; }

        /// <summary>Estimated Time of Departure.</summary>
        public DateTime ETD { get; private set; }

        /// <summary>Free text for special requirements (e.g., reefer points, pilots).</summary>
        public string? SpecialRequirements { get; private set; }

        /// <summary>Justification text required when Status == REJECTED.</summary>
        public string? Justification { get; private set; }

        /// <summary>Current status in the lifecycle.</summary>
        public Status Status { get; private set; }

        /// <summary>Associated dock (only when APPROVED).</summary>
        public StringId<Dock>? AssignedDock { get; private set; }

        /// <summary>Optional summary information about the crew.</summary>
        public CrewInformation? CrewInformation { get; set; }

        /// <summary>Registered crew members (owned entity list).</summary>
        private readonly List<CrewMember> _crew = new();
        public IReadOnlyCollection<CrewMember> Crew => _crew.AsReadOnly();

        /// <summary>Cargo manifests attached to this visit (unique by ID).</summary>
        private readonly List<CargoManifest> _manifests = new();
        public IReadOnlyCollection<CargoManifest> CargoManifests => _manifests.AsReadOnly();

        /// <summary>
        /// Creates a new draft (IN_PROGRESS) vessel visit.
        /// </summary>
        public VesselVisit(string id, DateTime eta, DateTime etd, string? specialRequirements = null)
        {
            Id = new StringId<VesselVisit>(id ?? throw new ArgumentNullException(nameof(id)));
            SetSchedule(eta, etd);
            SpecialRequirements = string.IsNullOrWhiteSpace(specialRequirements) ? null : specialRequirements.Trim();
            Status = Status.InProgress;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisit"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private VesselVisit() { } // For ORM
        
        // ---------------- Schedule & basic updates ----------------

        /// <summary>Updates ETA/ETD with validation (ETD must be >= ETA).</summary>
        private void SetSchedule(DateTime eta, DateTime etd)
        {
            if (etd < eta) throw new ArgumentException("ETD cannot be earlier than ETA.", nameof(etd));
            ETA = eta;
            ETD = etd;
        }

        /// <summary>Replaces special requirements text.</summary>
        public void PutSpecialRequirements(string? text)
            => SpecialRequirements = string.IsNullOrWhiteSpace(text) ? null : text.Trim();

        // ---------------- Crew ----------------

        /// <summary>Sets/replaces crew information and enforces security policy if needed.</summary>
        public void PutCrewInformation(CrewInformation info)
        {
            CrewInformation = info ?? throw new ArgumentNullException(nameof(info));
            if (HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>Adds or replaces a crew member by identity.</summary>
        public void AddOrReplaceCrewMember(CrewMember member)
        {
            ArgumentNullException.ThrowIfNull(member);
            var idx = _crew.FindIndex(m => m.Id == member.Id);
            if (idx >= 0) _crew[idx] = member; else _crew.Add(member);
        }

        /// <summary>Removes a crew member by CitizenId (no-op if not found).</summary>
        public void RemoveCrewMember(CitizenId citizenId)
        {
            if (citizenId is null) return;
            _crew.RemoveAll(m => m.Id == citizenId);
        }

        // ---------------- Cargo manifests ----------------

        /// <summary>Adds a manifest or replaces it if one with the same ID already exists.</summary>
        public void AddOrReplaceManifest(CargoManifest manifest)
        {
            ArgumentNullException.ThrowIfNull(manifest);
            var idx = _manifests.FindIndex(m => m.Id == manifest.Id);
            if (idx >= 0) _manifests[idx] = manifest; else _manifests.Add(manifest);

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>Removes a manifest by ID (no-op if not found).</summary>
        public void RemoveManifest(StringId<CargoManifest> manifestId)
        {
            _manifests.RemoveAll(m => m.Id == manifestId);
        }

        /// <summary>Replaces the entire cargo manifests list (IDs must be unique).</summary>
        public void ReplaceManifests(IEnumerable<CargoManifest> manifests)
        {
            ArgumentNullException.ThrowIfNull(manifests);
            var list = manifests.ToList();
            if (list.Any(m => m is null))
                throw new ArgumentException("CargoManifests cannot contain nulls.", nameof(manifests));
            if (list.GroupBy(m => m.Id).Any(g => g.Count() > 1))
                throw new ArgumentException("Duplicate CargoManifest Ids are not allowed.", nameof(manifests));

            _manifests.Clear();
            _manifests.AddRange(list);

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>Returns true if any attached manifest is dangerous/HAZMAT.</summary>
        private bool HasDangerousCargo()
            => _manifests.Any(m => m.IsDangerousOrHazardous());

        // ---------------- Workflow: submit / approve / reject ----------------

        /// <summary>Submits the visit for review (IN_PROGRESS → SUBMITTED).</summary>
        public void Submit()
        {
            if (Status != Status.InProgress)
                throw new InvalidOperationException("Only IN_PROGRESS visits can be submitted.");

            ValidateBeforeSubmit();

            Status = Status.Submitted;
            Justification = null;
        }

        /// <summary>Approves the visit and associates a dock (SUBMITTED → APPROVED).</summary>
        public void Approve(StringId<Dock> dockId)
        {
            if (Status != Status.Submitted)
                throw new InvalidOperationException("Only SUBMITTED visits can be approved.");

            AssignedDock = dockId ?? throw new ArgumentNullException(nameof(dockId));
            Status = Status.Approved;

            EnsureStateInvariants();
        }

        /// <summary>Rejects the visit with justification (SUBMITTED → REJECTED).</summary>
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

        /// <summary>Cancels the visit (allowed from IN_PROGRESS or SUBMITTED).</summary>
        public void Cancel(string? reason = null)
        {
            if (Status != Status.InProgress && Status != Status.Submitted)
                throw new InvalidOperationException("Only IN_PROGRESS or SUBMITTED visits can be cancelled.");

            AssignedDock = null;
            Status = Status.Cancelled;
            Justification = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
        }

        // ---------------- Validation helpers ----------------

        /// <summary>
        /// Validations before submit:
        /// - Must have at least one manifest
        /// - If any manifest is dangerous and crew info exists, officers are required
        /// - ETD ≥ ETA (enforced in SetSchedule)
        /// </summary>
        private void ValidateBeforeSubmit()
        {
            if (_manifests.Count == 0)
                throw new InvalidOperationException("At least one cargo manifest is required to submit.");

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>
        /// Ensures state-dependent invariants.
        /// - APPROVED requires AssignedDock
        /// - REJECTED requires Justification
        /// </summary>
        private void EnsureStateInvariants()
        {
            switch (Status)
            {
                case Status.Approved when AssignedDock is null:
                    throw new InvalidOperationException("Approved visit must have an assigned dock.");
                case Status.Rejected when string.IsNullOrWhiteSpace(Justification):
                    throw new InvalidOperationException("Rejected visit must have a justification.");
                case Status.InProgress:
                case Status.Submitted:
                case Status.Cancelled:
                    break;
                default:
                    throw new ArgumentOutOfRangeException();
            }
        }

        /// <summary>Readable string for notifications/logging.</summary>
        public override string ToString()
            => $"{Id.AsString()} [{Status}] ETA {ETA:yyyy-MM-dd HH:mm} ETD {ETD:yyyy-MM-dd HH:mm} " +
               $"Dock={(AssignedDock?.AsString() ?? "-")} Manifests={_manifests.Count}";
    }
}