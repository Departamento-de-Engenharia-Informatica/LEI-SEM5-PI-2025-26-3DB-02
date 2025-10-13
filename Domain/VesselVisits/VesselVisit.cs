using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    public sealed class VesselVisit : IAggregateRoot<StringId<VesselVisit>>
    {
        public StringId<VesselVisit> Id { get; private set; }
        public DateTime ETA { get; private set; }
        public DateTime ETD { get; private set; }
        public string? Justification { get; private set; }
        public Status Status { get; private set; }
        public StringId<Dock> AssignedDock { get; private set; }

        // Crew information as value object
        public CrewInformation? CrewInformation { get; private set; }

        // EF Core–friendly collection
        public List<CargoManifest> CargoManifests { get; private set; } = new();
        
        /// <summary>
        /// Creates a new VesselVisit with required ETA and ETD.
        /// </summary>
        /// <param name="id">Unique visit identifier</param>
        /// <param name="eta">Estimated Time of Arrival</param>
        /// <param name="etd">Estimated Time of Departure</param>
        /// <param name="specialRequirements">Optional special requirements</param>
        /// <param name="assignedDock">Optional assigned dock</param>
        /// <param name="crewInfo">Optional initial crew information</param>
        /// <param name="cargoManifests">Optional initial cargo manifests</param>
        public VesselVisit(
            StringId<VesselVisit> id,
            DateTime eta,
            DateTime etd,
            StringId<Dock> assignedDock,
            CrewInformation? crewInfo = null,
            List<CargoManifest>? cargoManifests = null)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            SetSchedule(eta, etd);
            AssignedDock = assignedDock;
            CrewInformation = crewInfo;
            CargoManifests = cargoManifests ?? new List<CargoManifest>();
            Status = Status.InProgress;
        }


        private VesselVisit() { } // For EF Core

        private void SetSchedule(DateTime eta, DateTime etd)
        {
            if (etd < eta) throw new ArgumentException("ETD cannot be earlier than ETA.", nameof(etd));
            ETA = eta;
            ETD = etd;
        }
        
        public void AddOrReplaceManifest(CargoManifest manifest)
        {
            ArgumentNullException.ThrowIfNull(manifest);
            var idx = CargoManifests.FindIndex(m => m.Id == manifest.Id);
            if (idx >= 0) CargoManifests[idx] = manifest; else CargoManifests.Add(manifest);

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        public void RemoveManifest(StringId<CargoManifest> manifestId)
            => CargoManifests.RemoveAll(m => m.Id == manifestId);

        public void ReplaceManifests(IEnumerable<CargoManifest> manifests)
        {
            ArgumentNullException.ThrowIfNull(manifests);
            var list = manifests.ToList();
            if (list.Any(m => m is null))
                throw new ArgumentException("CargoManifests cannot contain nulls.", nameof(manifests));
            if (list.GroupBy(m => m.Id).Any(g => g.Count() > 1))
                throw new ArgumentException("Duplicate CargoManifest Ids are not allowed.", nameof(manifests));

            CargoManifests.Clear();
            CargoManifests.AddRange(list);

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

        private bool HasDangerousCargo()
            => CargoManifests.Any(m => m.IsDangerousOrHazardous());

        public void Submit()
        {
            if (Status != Status.InProgress)
                throw new InvalidOperationException("Only IN_PROGRESS visits can be submitted.");

            ValidateBeforeSubmit();
            Status = Status.Submitted;
            Justification = null;
        }

        public void Approve(StringId<Dock> dockId)
        {
            if (Status != Status.Submitted)
                throw new InvalidOperationException("Only SUBMITTED visits can be approved.");

            AssignedDock = dockId ?? throw new ArgumentNullException(nameof(dockId));
            Status = Status.Approved;
            EnsureStateInvariants();
        }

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

        public void Cancel(string? reason = null)
        {
            if (Status != Status.InProgress && Status != Status.Submitted)
                throw new InvalidOperationException("Only IN_PROGRESS or SUBMITTED visits can be cancelled.");

            AssignedDock = null;
            Status = Status.Cancelled;
            Justification = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
        }

        private void ValidateBeforeSubmit()
        {
            if (CargoManifests.Count == 0)
                throw new InvalidOperationException("At least one cargo manifest is required to submit.");

            if (CrewInformation is not null && HasDangerousCargo())
                CrewInformation.EnsureSecurityPolicy(cargoIsDangerous: true);
        }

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

        public override string ToString()
        {
            var crewCount = CrewInformation?.CrewMembers.Count ?? 0;
            return $"{Id.AsString()} [{Status}] ETA {ETA:yyyy-MM-dd HH:mm} ETD {ETD:yyyy-MM-dd HH:mm} " +
                   $"Dock={(AssignedDock?.AsString() ?? "-")} Manifests={CargoManifests.Count} Crew={crewCount}";
        }
    }
}
