using System.Linq;
using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.VesselVisits.Dtos;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselVisits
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

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisitService"/> class.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work used to commit transactions.</param>
        /// <param name="dockRepository">Repository for managing <see cref="Dock"/> entities.</param>
        /// <param name="repository">Repository for vessel visit aggregates.</param>
        public VesselVisitService(IUnitOfWork unitOfWork, IDockRepository dockRepository,
            IVesselVisitRepository repository)
        {
            _unitOfWork = unitOfWork;
            _dockRepository = dockRepository;
            _repository = repository;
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

            // 2) Build aggregate from DTO
            var visit = dto.FromCreatingDto();

            // 3a) Visit ID must NOT exist already
            await EnsureVisitIdDoesNotExistAsync(visit);

            // 3b) CargoManifest IDs must be non-empty and unique within this visit
            ValidateManifestsAndIdsUniqueWithinVisit(visit);

            // 3c) No duplicate crew members (same CitizenId) within this visit
            EnsureNoDuplicateCrewMembers(visit);

            // 3d) Optional: container IDs must be non-empty and unique per manifest
            ValidateContainersUniquePerManifest(visit);

            // 4) Persist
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
        /// Approves a visit and assigns a dock, validating state, dock existence and schedule conflicts.
        /// </summary>
        public async Task<VesselVisitDto?> ApproveAsync(string id, string dockId)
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
        public async Task<VesselVisitDto?> RejectAsync(string id, string justification)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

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
                                .Empty<APBA_PortManagementAPI.Domain.CargoManifests.Containers.ContainerDto>())
                            .Select(cDto =>
                            {
                                var space =
                                    new APBA_PortManagementAPI.Domain.CargoManifests.Containers.ContainerSpaceStruct(
                                        row: cDto.Space.Row,
                                        bay: cDto.Space.Bay,
                                        tier: cDto.Space.Tier
                                    );

                                return APBA_PortManagementAPI.Domain.CargoManifests.Containers.Container.Create(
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
    }
}