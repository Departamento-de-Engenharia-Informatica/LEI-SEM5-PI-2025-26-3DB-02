using APBA_PortManagementAPI.Domain.Enums;      
using APBA_PortManagementAPI.Domain.Shared;              
using APBA_PortManagementAPI.Domain.ValueObjects;        
                                                        
namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Vessel Visit aggregate root.
    /// - Tracks ETA/ETD, status, special requirements and optional justification.
    /// - Holds CrewInformation and Crew members.
    /// - Holds a list of CargoManifests (can be > 1).
    /// - May reference an associated Dock when APPROVED.
    /// </summary>
    public sealed class VesselVisit : AggregateRoot<StringId<VesselVisit>>
    {
        /// <summary>Strongly-typed string identity.</summary>
        public StringId<VesselVisit> Id { get; protected set; } = null!;

        /// <summary>Estimated Time of Arrival.</summary>
        public DateTime ETA { get; private set; }

        /// <summary>Estimated Time of Departure.</summary>
        public DateTime ETD { get; private set; }

        /// <summary>Free text for special requirements (e.g., reefer points, pilots).</summary>
        public string? SpecialRequirements { get; private set; }

        /// <summary>Justification text required when Status == REJECTED.</summary>
        public string? Justification { get; private set; }

        /// <summary>Current status in the lifecycle (IN_PROGRESS, SUBMITTED, APPROVED, REJECTED, CANCELLED).</summary>
        public Status Status { get; private set; }

        /// <summary>Associated dock (only when APPROVED).</summary>
        public StringId<Entities.Dock>? AssignedDock { get; private set; }

        /// <summary>Optional summary information about the crew.</summary>
        public CrewInformation? CrewInformation { get; private set; }

        /// <summary>Registered crew members (owned entity list).</summary>
        private readonly List<CrewMember> _crew = new();
        public IReadOnlyCollection<CrewMember> Crew => _crew.AsReadOnly();

        /// <summary>Cargo manifests attached to this visit (unique by ID).</summary>
        private readonly List<CargoManifest.CargoManifest> _manifests = new();
        public IReadOnlyCollection<CargoManifest.CargoManifest> CargoManifests => _manifests.AsReadOnly();

        /// <summary>Protected constructor for ORM.</summary>
        protected VesselVisit() { }

        /// <summary>
        /// Creates a new draft (IN_PROGRESS) vessel visit.
        /// </summary>
        public VesselVisit(string id, DateTime eta, DateTime etd, string? specialRequirements = null)
        {
            this.Id = new StringId<VesselVisit>(id ?? throw new ArgumentNullException(nameof(id)));
            SetSchedule(eta, etd);
            SpecialRequirements = string.IsNullOrWhiteSpace(specialRequirements) ? null : specialRequirements.Trim();
            Status = Status.InProgress;
        }

        // ---------------- Schedule & basic updates ----------------

        /// <summary>
        /// Updates ETA/ETD with validation (ETD must be >= ETA).
        /// </summary>
        public void SetSchedule(DateTime eta, DateTime etd)
        {
            if (etd < eta) throw new ArgumentException("ETD cannot be earlier than ETA.", nameof(etd));
            ETA = eta;
            ETD = etd;
        }

        /// <summary>
        /// Replaces special requirements text.
        /// </summary>
        public void PutSpecialRequirements(string? text)
            => SpecialRequirements = string.IsNullOrWhiteSpace(text) ? null : text.Trim();

        // ---------------- Crew ----------------

        /// <summary>
        /// Sets/replace the crew information and validates security policy if cargo is dangerous.
        /// </summary>
        public void PutCrewInformation(CrewInformation info)
        {
            CrewInformation = info ?? throw new ArgumentNullException(nameof(info));
            // if any manifest is dangerous/hazmat, enforce crew security policy
            if (HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: HasDangerousCargo());
        }

        /// <summary>
        /// Adds or replaces a crew member by identity (CitizenId).
        /// </summary>
        public void AddOrReplaceCrewMember(CrewMember member)
        {
            if (member is null) throw new ArgumentNullException(nameof(member));
            var idx = _crew.FindIndex(m => m.CitizenId == member.CitizenId);
            if (idx >= 0) _crew[idx] = member; else _crew.Add(member);
        }

        /// <summary>
        /// Removes a crew member by CitizenId (no-op if not found).
        /// </summary>
        public void RemoveCrewMember(CitizenId citizenId)
        {
            if (citizenId is null) return;
            _crew.RemoveAll(m => m.CitizenId == citizenId);
        }

        // ---------------- Cargo manifests ----------------

        /// <summary>
        /// Adds a manifest or replaces it if one with the same ID already exists.
        /// </summary>
        public void AddOrReplaceManifest(CargoManifest.CargoManifest manifest)
        {
            if (manifest is null) throw new ArgumentNullException(nameof(manifest));
            var idx = _manifests.FindIndex(m => m.Id == manifest.Id);
            if (idx >= 0) _manifests[idx] = manifest; else _manifests.Add(manifest);

            // If cargo becomes dangerous, ensure crew security policy (if crew info exists).
            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>
        /// Removes a manifest by ID (no-op if not found).
        /// </summary>
        public void RemoveManifest(StringId<CargoManifest.CargoManifest> manifestId)
        {
            _manifests.RemoveAll(m => m.Id == manifestId);
        }

        /// <summary>
        /// Replaces the entire cargo manifests list (must be unique by ID).
        /// </summary>
        public void ReplaceManifests(IEnumerable<CargoManifest.CargoManifest> manifests)
        {
            if (manifests is null) throw new ArgumentNullException(nameof(manifests));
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

        /// <summary>
        /// Returns true if any attached manifest is dangerous or HAZMAT.
        /// </summary>
        public bool HasDangerousCargo()
            => _manifests.Any(m => m.IsDangerousOrHazardous());

        // ---------------- Workflow: submit / approve / reject ----------------

        /// <summary>
        /// Submits the visit for review (from IN_PROGRESS to SUBMITTED).
        /// Requires at least one cargo manifest.
        /// </summary>
        public void Submit()
        {
            if (Status != Status.InProgress)
                throw new InvalidOperationException("Only IN_PROGRESS visits can be submitted.");

            ValidateBeforeSubmit();

            Status = Status.Submitted;
            Justification = null; // clear previous rejection if any
        }

        /// <summary>
        /// Approves the visit and associates a dock (from SUBMITTED to APPROVED).
        /// </summary>
        public void Approve(StringId<Entities.Dock> dockId)
        {
            if (Status != Status.Submitted)
                throw new InvalidOperationException("Only SUBMITTED visits can be approved.");
            AssignedDock = dockId ?? throw new ArgumentNullException(nameof(dockId));
            Status = Status.Approved;

            EnsureStateInvariants();
        }

        /// <summary>
        /// Rejects the visit with justification (from SUBMITTED to REJECTED).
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
        /// Cancels the visit (allowed from IN_PROGRESS or SUBMITTED).
        /// </summary>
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
        /// Validations to run before submitting:
        /// - Must have at least one manifest.
        /// - If any manifest is dangerous/hazmat and crew info exists, security officers are required.
        /// - ETD must be >= ETA (already enforced by SetSchedule).
        /// </summary>
        private void ValidateBeforeSubmit()
        {
            if (_manifests.Count == 0)
                throw new InvalidOperationException("At least one cargo manifest is required to submit.");

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        /// <summary>
        /// Ensures state-dependent invariants:
        /// - APPROVED requires AssignedDock
        /// - REJECTED requires Justification
        /// </summary>
        public void EnsureStateInvariants()
        {
            if (Status == Status.Approved && AssignedDock is null)
                throw new InvalidOperationException("Approved visit must have an assigned dock.");
            if (Status == Status.Rejected && string.IsNullOrWhiteSpace(Justification))
                throw new InvalidOperationException("Rejected visit must have a justification.");
        }

        /// <summary>
        /// String representation for a vessel visit notification.
        /// </summary>
        public override string ToString()
            => $"{Id.AsString()} [{Status}] ETA {ETA:yyyy-MM-dd HH:mm} ETD {ETD:yyyy-MM-dd HH:mm} Dock={AssignedDock?.AsString() ?? "-"} Manifests={_manifests.Count}";
    }
}
