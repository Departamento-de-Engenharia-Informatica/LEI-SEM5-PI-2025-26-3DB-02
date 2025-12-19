using APBA_PortManagementAPI.Backend.Domain.AuditLogg;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Repository;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.Vessels;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits
{
    /// <summary>
    /// Application service for managing <see cref="VesselVisit"/> aggregates.
    /// Coordinates repository access, unit of work, and DTO mapping.
    /// </summary>
    public class VesselVisitService
    {
        private readonly IVesselVisitRepository _repository;
        private readonly IUnitOfWork _unitOfWork;
        private readonly IDockRepository _dockRepository;
        private readonly IShippingAgentRepRepository _shippingAgentRepRepository;
        private readonly IVesselRepository _vesselRepository;
        private readonly IAuditLogRepository _auditLogRepository;
        
        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisitService"/> class.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work used to commit transactions.</param>
        /// <param name="dockRepository">Repository for managing <see cref="Dock"/> entities.</param>
        /// <param name="shippingAgentRepRepository">Repository for managing <see cref="ShippingAgentRep"/> entities.</param>
        /// <param name="vesselRepository">Repository for managing <see cref="Vessel"/> entities.</param>
        /// <param name="repository">Repository for vessel visit aggregates.</param>
        public VesselVisitService(IUnitOfWork unitOfWork, IDockRepository dockRepository,
            IShippingAgentRepRepository shippingAgentRepRepository,
            IVesselRepository vesselRepository, IVesselVisitRepository repository,
            IAuditLogRepository auditLogRepository)
        {
            _unitOfWork = unitOfWork;
            _dockRepository = dockRepository;
            _shippingAgentRepRepository = shippingAgentRepRepository;
            _vesselRepository = vesselRepository;
            _repository = repository;
            _auditLogRepository = auditLogRepository;
        }

        /// <summary>
        /// Retrieves all vessel visits and maps them to DTOs.
        /// </summary>
        /// <returns>List of <see cref="VesselVisitDto"/>.</returns>
        public async Task<List<VesselVisitDto>> GetAllAsync()
            => (await _repository.GetAllAsync()).ToDtoList();

        /// <summary>
        /// Retrieves a vessel visit by ID and maps it to a DTO.
        /// </summary>
        /// <param name="id">Strong-typed visit identifier.</param>
        /// <returns>The DTO if found; otherwise, <c>null</c>.</returns>
        public async Task<VesselVisitDto?> GetByIdAsync(StringId<VesselVisit> id)
            => (await _repository.GetByIdAsync(id))?.ToDto();

        /// <summary>
        /// Creates a new <see cref="VesselVisit"/> from the given DTO, validates
        /// business rules (without mutating IDs), and persists it.
        /// </summary>
        /// <param name="dto">Input data to create the vessel visit.</param>
        /// <returns>The created vessel visit as a DTO.</returns>
        /// <exception cref="ArgumentNullException">Thrown if <paramref name="dto"/> is null.</exception>
        /// <exception cref="InvalidOperationException">
        /// Thrown when the assigned dock does not exist or any validation rule fails
        /// (duplicate/empty identifiers, duplicate crew member, etc.).
        /// </exception>
        public async Task<VesselVisitDto> AddAsync(CreatingVesselVisitDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            // 1) Dock must exist
            var dockId = new StringId<Dock>(dto.AssignedDockId);
            var dock = await _dockRepository.GetDockIdAsync(dockId);
            if (dock is null)
                throw new InvalidOperationException($"Assigned dock '{dto.AssignedDockId}' does not exist.");

            // 2) Validate Representative
            var representativeId = new CitizenId(dto.RepresentativeId);
            var representative = await _shippingAgentRepRepository.GetByIdAsync(representativeId);
            if (representative is null)
                throw new InvalidOperationException($"Assigned Representative '{representativeId}' does not exist.");

            var orgId = representative.OrgTaxNumber;

            var vessel = await _vesselRepository.GetByOrganizationIdAsync(orgId);
            if (vessel is null)
                throw new InvalidOperationException($"No vessel registered for organization '{orgId.AsString()}'.");

            // 3) Build aggregate from DTO
            var visit = dto.FromCreatingDto(vessel.Id);

            // 4a) Visit ID must NOT exist already
            await EnsureVisitIdDoesNotExistAsync(visit);

            // 4b) CargoManifest IDs must be non-empty and unique within this visit
            ValidateManifestsAndIdsUniqueWithinVisit(visit);

            // 4c) No duplicate crew members (same CitizenId) within this visit
            EnsureNoDuplicateCrewMembers(visit);

            // 4d) Optional: container IDs must be non-empty and unique per manifest
            ValidateContainersUniquePerManifest(visit);

            // 5) Persist
            await _repository.AddAsync(visit);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Validates that the vessel visit identifier does not exist in the database.
        /// Throws if the ID is already taken.
        /// </summary>
        private async Task EnsureVisitIdDoesNotExistAsync(VesselVisit visit)
        {
            var exists = await _repository.GetByIdAsync(visit.Id) != null;
            if (exists)
                throw new InvalidOperationException(
                    $"VesselVisit with Id '{visit.Id.AsString()}' already exists. " +
                    "Please provide a unique visit Id.");
        }

        /// <summary>
        /// Validates that each cargo manifest has a non-empty ID and that all manifest IDs
        /// are unique within the given visit.
        /// </summary>
        private static void ValidateManifestsAndIdsUniqueWithinVisit(VesselVisit visit)
        {
            if (visit.CargoManifests == null || visit.CargoManifests.Count == 0)
                throw new InvalidOperationException("At least one cargo manifest is required within a vessel visit.");

            var errors = new List<string>();
            var seen = new HashSet<string>(StringComparer.Ordinal);

            foreach (var id in visit.CargoManifests.Select(m => m.Id.AsString()))
            {
                if (string.IsNullOrWhiteSpace(id))
                {
                    errors.Add("CargoManifest Id is empty.");
                    continue;
                }

                if (!seen.Add(id))
                    errors.Add($"Duplicate CargoManifest Id '{id}' within the same visit.");
            }

            if (errors.Count > 0)
                throw new InvalidOperationException(string.Join(" ", errors));
        }

        /// <summary>
        /// Validates that there are no duplicate crew members (by CitizenId)
        /// within the same vessel visit.
        /// </summary>
        private static void EnsureNoDuplicateCrewMembers(VesselVisit visit)
        {
            var ci = visit.CrewInformation;
            if (ci?.CrewMembers is null || ci.CrewMembers.Count == 0) return;

            var groups = ci.CrewMembers.GroupBy(cm => cm.Id.AsString(), StringComparer.Ordinal);
            var dupes = groups.Where(g => g.Count() > 1).Select(g => g.Key).ToList();

            if (dupes.Count > 0)
                throw new InvalidOperationException(
                    $"Duplicate crew member(s) in the same visit: {string.Join(", ", dupes)}. " +
                    "Each citizen (CitizenId) can only appear once per visit.");
        }

        /// <summary>
        /// (Optional) Validates that container IDs are non-empty and unique per manifest.
        /// Throws with details when violations are found.
        /// </summary>
        private static void ValidateContainersUniquePerManifest(VesselVisit visit)
        {
            var allErrors = new List<string>();

            foreach (var m in visit.CargoManifests)
            {
                if (m.Containers is null || m.Containers.Count == 0) continue;

                var seen = new HashSet<string>(StringComparer.Ordinal);
                foreach (var id in m.Containers.Select(c => c.Id.AsString()))
                {
                    if (string.IsNullOrWhiteSpace(id))
                        allErrors.Add("Container Id is empty.");
                    else if (!seen.Add(id))
                        allErrors.Add($"Duplicate Container Id '{id}' within the same manifest '{m.Id.AsString()}'.");
                }
            }

            if (allErrors.Count > 0)
                throw new InvalidOperationException(string.Join(" ", allErrors));
        }

        /// <summary>
        /// Deletes a vessel visit by string ID.
        /// </summary>
        public async Task<VesselVisitDto?> DeleteAsync(string id)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            _repository.Remove(visit);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Submits a vessel visit for approval.
        /// </summary>
        public async Task<VesselVisitDto?> SubmitAsync(string id)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            visit.Submit();
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Approves a vessel visit and assigns a dock.
        /// </summary>
        /// <summary>
        /// Approves a visit and assigns a dock, validating state, dock existence and schedule conflicts.
        /// </summary>
        public async Task<VesselVisitDto?> ApproveAsync(string id, string dockId, string OfficerId)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            if (visit.Status == Status.Approved)
                throw new InvalidOperationException($"The vessel visit '{id}' has already been approved.");

            if (visit.Status != Status.Submitted)
                throw new InvalidOperationException("Only SUBMITTED visits can be approved.");

            var dock = await _dockRepository.GetByIdAsync(new StringId<Dock>(dockId))
                       ?? throw new ArgumentException($"Dock '{dockId}' not found.", nameof(dockId));

            var approvedOnDock = await _repository.FindApprovedByDockAsync(dock.Id);

            var clash = approvedOnDock.FirstOrDefault(v =>
                v.AssignedDock.Equals(dock.Id) &&
                IntervalsOverlap(visit.ETA, visit.ETD, v.ETA, v.ETD));

            if (clash is not null)
                throw new InvalidOperationException(
                    $"Dock '{dockId}' is already occupied by visit '{clash.Id}' between {clash.ETA:o} and {clash.ETD:o}.");
            
            Console.Write("fine here");
            
            var auditLog = AuditLogMapper.CreateAuditLog(
                visit.Id.EntityID,
                OfficerId,
                "Approved"
            );
            Console.Write("fine here");
            
            await _auditLogRepository.AddAsync(auditLog);
            
            Console.Write("fine here");
            
            visit.Approve(dock.Id);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Returns <c>true</c> if the half-open intervals [<paramref name="aStart"/>, <paramref name="aEnd"/>)
        /// and [<paramref name="bStart"/>, <paramref name="bEnd"/> ) overlap.
        /// </summary>
        private static bool IntervalsOverlap(DateTime aStart, DateTime aEnd, DateTime bStart, DateTime bEnd)
            => aStart < bEnd && bStart < aEnd; // [aStart, aEnd) intersects [bStart, bEnd)

        /// <summary>
        /// Rejects a vessel visit with a justification.
        /// </summary>
        public async Task<VesselVisitDto?> RejectAsync(string id, string justification, string OfficerId)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            if (visit.Status != Status.Submitted)
                throw new InvalidOperationException("Only SUBMITTED visits can be approved.");
            
            var auditLog = AuditLogMapper.CreateAuditLog(
                visit.Id.ToString(),
                OfficerId,
                "Rejected"
            );
            await _auditLogRepository.AddAsync(auditLog);
            
            visit.Reject(justification);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Cancels a vessel visit with an optional reason.
        /// </summary>
        public async Task<VesselVisitDto?> CancelAsync(string id, string? reason)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            visit.Cancel(reason);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Applies partial updates to a VesselVisit while it is IN_PROGRESS.
        /// Only supplied fields are updated; Id and Status are never modified here.
        /// </summary>
        /// <param name="id">Visit Id as string.</param>
        /// <param name="dto">Partial update payload.</param>
        /// <returns>Updated visit DTO, or null if not found.</returns>
        public async Task<VesselVisitDto?> EditInProgressAsync(string id, UpdatingVesselVisitDto dto)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            // Map CrewInfo (optional)
            CrewInformation? newCrew = null;
            if (dto.CrewInfo is not null)
            {
                var crewMembers = (dto.CrewInfo.CrewMembers ?? new())
                    .Select(cm => new CrewMember(
                        new CitizenId(cm.CitizenId),
                        new Name(cm.Name.FirstName, cm.Name.LastName),
                        cm.Nationality
                    ))
                    .ToList();

                var officers = dto.CrewInfo.SecurityOfficers ?? new();

                newCrew = CrewInformation.Create(
                    dto.CrewInfo.CaptainName,
                    dto.CrewInfo.CrewMembersNumber,
                    crewMembers,
                    officers
                );
            }

            // Map Manifests (optional full replacement)
            IEnumerable<CargoManifest>? manifests = null;
            if (dto.Manifests is not null)
            {
                manifests = dto.Manifests.Select(mDto =>
                    {
                        var manifest = new CargoManifest(
                            new StringId<CargoManifest>(mDto.Id),
                            mDto.Description,
                            mDto.CargoType
                        );

                        // null-safe + fully qualified to avoid type conflicts
                        var containers = (mDto.Containers ?? Enumerable
                                .Empty<ContainerDto>())
                            .Select(cDto =>
                            {
                                var space =
                                    new ContainerSpaceStruct(
                                        row: cDto.Space.Row,
                                        bay: cDto.Space.Bay,
                                        tier: cDto.Space.Tier
                                    );

                                return Container.Create(
                                    containerId: cDto.Id,
                                    description: cDto.Description,
                                    space: space
                                );
                            })
                            .ToList();

                        manifest.ReplaceContainers(containers);
                        return manifest;
                    })
                    .ToList();
            }

            // Apply changes on the aggregate (keeps invariants and remains InProgress)
            visit.UpdateInProgress(
                newEta: dto.EtaUtc,
                newEtd: dto.EtdUtc,
                newCrewInfo: newCrew,
                replaceManifests: manifests
            );

            await _unitOfWork.CommitAsync();
            return visit.ToDto();
        }

        /// <summary>
        /// Retrieves vessel visit notifications visible to the specified representative,
        /// applying optional filters for vessel, status, representative, and ETA/ETD range.
        /// </summary>
        /// <param name="callerRepId">Identifier of the representative performing the search.</param>
        /// <param name="vesselImo">Optional IMO number of the vessel to filter by.</param>
        /// <param name="status">Optional status filter for the visit (e.g., Pending, Approved).</param>
        /// <param name="representativeId">Optional representative ID to filter visits submitted by a specific rep.</param>
        /// <param name="fromEtaUtc">Optional lower bound for ETA (Estimated Time of Arrival) in UTC.</param>
        /// <param name="toEtaUtc">Optional upper bound for ETA (Estimated Time of Arrival) in UTC.</param>
        /// <param name="fromEtdUtc">Optional lower bound for ETD (Estimated Time of Departure) in UTC.</param>
        /// <param name="toEtdUtc">Optional upper bound for ETD (Estimated Time of Departure) in UTC.</param>
        /// <param name="page">Page number for paginated results (defaults to 1).</param>
        /// <param name="pageSize">Number of items per page (defaults to 50).</param>
        /// <returns>
        /// A list of <see cref="VesselVisitDto"/> objects matching the applied filters
        /// and visible to the caller’s organization.
        /// </returns>
        /// <exception cref="InvalidOperationException">Thrown if the caller representative does not exist.</exception>
        public async Task<List<VesselVisitDto>> SearchAsync(
            CitizenId callerRepId,
            string? vesselImo = null,
            Status? status = null,
            string? representativeId = null,
            DateTime? fromEtaUtc = null,
            DateTime? toEtaUtc = null,
            DateTime? fromEtdUtc = null,
            DateTime? toEtdUtc = null,
            int page = 1,
            int pageSize = 0)
        {
            var caller = await _shippingAgentRepRepository.GetByIdAsync(callerRepId)
                         ?? throw new InvalidOperationException("Representative not found");

            var orgTaxNumber = caller.OrgTaxNumber;
            var allowedRepIds = await _shippingAgentRepRepository.GetIdsByOrganizationAsync(orgTaxNumber);

            Imo? imo = string.IsNullOrWhiteSpace(vesselImo)
                ? null
                : new Imo(int.Parse(vesselImo));

            CitizenId? repFilter = string.IsNullOrWhiteSpace(representativeId)
                ? null
                : new CitizenId(representativeId);

            int skip = 0;
            int take = pageSize <= 0 ? 0 : pageSize * Math.Max(page, 1);

            var visits = await _repository.SearchAsync(
                allowedRepIds, imo, status, repFilter,
                fromEtaUtc, toEtaUtc, fromEtdUtc, toEtdUtc,
                skip, take);

            return visits.ToDtoList();
        }
        
        /// <summary>
        /// Reassigns a dock to an existing approved vessel visit.
        /// </summary>
        public async Task<VesselVisitDto?> ReassignDockAsync(string visitId, string newDockId)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(visitId));
            if (visit is null) return null;
            
            var dock = await _dockRepository.GetByIdAsync(new StringId<Dock>(newDockId))
                       ?? throw new ArgumentException($"Dock '{newDockId}' not found.");
            
            visit.ReassignDock(dock.Id);
            await _unitOfWork.CommitAsync();
            return visit.ToDto();
        }
    }
}