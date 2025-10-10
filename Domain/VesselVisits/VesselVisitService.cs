using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.VesselVisits.Dtos;
using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Application service that manages Vessel Visits.
    /// Provides methods to create, retrieve, and update visit data,
    /// including workflow actions (submit, approve, reject, cancel),
    /// and associations with crew and cargo manifests.
    /// </summary>
    public class VesselVisitService
    {
        private readonly IVesselVisitRepository _vesselVisitRepository;
        private readonly IUnitOfWork _uow;

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisitService"/> class.
        /// </summary>
        /// <param name="uow">Unit of Work to ensure transactional consistency.</param>
        /// <param name="vesselVisitRepository">Repository for vessel visit persistence.</param>
        public VesselVisitService(IUnitOfWork uow, IVesselVisitRepository vesselVisitRepository)
        {
            _uow = uow;
            _vesselVisitRepository = vesselVisitRepository;
        }

        /// <summary>
        /// Retrieves all vessel visits as DTOs.
        /// </summary>
        public async Task<List<VesselVisitDto>> GetAllAsync()
        {
            var list = await _vesselVisitRepository.GetAllAsync();
            return list.ConvertAll(ToDto);
        }

        /// <summary>
        /// Retrieves a specific vessel visit by its unique identifier.
        /// </summary>
        public async Task<VesselVisitDto?> GetByIdAsync(StringId<VesselVisit> id)
        {
            var vv = await _vesselVisitRepository.GetByIdAsync(id);
            return vv is null ? null : ToDto(vv);
        }

        /// <summary>
        /// Creates a new vessel visit from a DTO and saves it to the repository.
        /// Optionally adds crew information and cargo manifests.
        /// </summary>
        public async Task<VesselVisitDto> AddAsync(CreatingVesselVisitDto dto)
        {
            var visit = new VesselVisit(
                id: dto.Id,
                eta: dto.EtaUtc,
                etd: dto.EtdUtc,
                specialRequirements: dto.SpecialRequirements
            );

            // Optional: add crew information
            if (dto.CrewInfo is not null)
            {
                var crewInfo = ToValueObject(dto.CrewInfo);
                visit.PutCrewInformation(crewInfo);
            }

            // Optional: add crew members
            if (dto.Crew is not null)
            {
                foreach (var member in dto.Crew.Select(m => new CrewMember(
                             id: new CitizenId(m.CitizenId),
                             name: new Name(m.Name),
                             nationality: m.Nationality
                         )))
                {
                    visit.AddOrReplaceCrewMember(member);
                }
            }

            // Optional: add cargo manifests
            if (dto.Manifests is not null)
            {
                foreach (var manifest in from mf in dto.Manifests
                                         let cargoType = mf.IsDangerousOrHazardous ? CargoType.Dangerous : CargoType.General
                                         select CargoManifest.Create(
                                             id: mf.Id,
                                             description: "(auto) linked from visit",
                                             cargoType: cargoType
                                         ))
                {
                    visit.AddOrReplaceManifest(manifest);
                }
            }

            await _vesselVisitRepository.AddAsync(visit);
            await _uow.CommitAsync();

            return ToDto(visit);
        }

        // -------------------- Workflow Methods --------------------

        /// <summary>
        /// Submits a vessel visit for approval.
        /// </summary>
        public async Task<VesselVisitDto?> SubmitAsync(string id)
        {
            var vv = await _vesselVisitRepository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (vv is null) return null;

            vv.Submit();
            await _uow.CommitAsync();
            return ToDto(vv);
        }

        /// <summary>
        /// Approves a vessel visit and assigns it to a dock.
        /// </summary>
        public async Task<VesselVisitDto?> ApproveAsync(string id, string dockId)
        {
            var vv = await _vesselVisitRepository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (vv is null) return null;

            vv.Approve(new StringId<Dock>(dockId));
            await _uow.CommitAsync();
            return ToDto(vv);
        }

        /// <summary>
        /// Rejects a vessel visit with a given justification.
        /// </summary>
        public async Task<VesselVisitDto?> RejectAsync(string id, string justification)
        {
            var vv = await _vesselVisitRepository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (vv is null) return null;

            vv.Reject(justification);
            await _uow.CommitAsync();
            return ToDto(vv);
        }

        /// <summary>
        /// Cancels a vessel visit (optionally providing a reason).
        /// </summary>
        public async Task<VesselVisitDto?> CancelAsync(string id, string? reason = null)
        {
            var vv = await _vesselVisitRepository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (vv is null) return null;

            vv.Cancel(reason);
            await _uow.CommitAsync();
            return ToDto(vv);
        }

        /// <summary>
        /// Deletes a vessel visit from the repository.
        /// </summary>
        public async Task<VesselVisitDto?> DeleteAsync(string id)
        {
            var vv = await _vesselVisitRepository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (vv is null) return null;

            _vesselVisitRepository.Remove(vv);
            await _uow.CommitAsync();
            return ToDto(vv);
        }

        // -------------------- Mapping Helpers --------------------

        /// <summary>
        /// Converts a <see cref="VesselVisit"/> aggregate to a <see cref="VesselVisitDto"/>.
        /// Includes nested crew and cargo manifests.
        /// </summary>
        private static VesselVisitDto ToDto(VesselVisit v)
        {
            var crewInfoDto = v.CrewInformation is null ? null : FromValueObject(v.CrewInformation);

            var crewDtos = v.Crew
                .Select(cm => new CrewMemberDto(
                    citizenId: cm.Id.AsString(),
                    name: cm.Name.AsString(),
                    nationality: cm.Nationality))
                .ToList();

            var manifests = v.CargoManifests
                .Select(m =>
                {
                    var cargoType = m.IsDangerousOrHazardous() ? CargoType.Dangerous : CargoType.General;

                    var containers = m.Containers.Select(c =>
                        new ContainerDto(
                            id: c.Id.AsString(),
                            description: c.ToString(),
                            space: new ContainerSpaceDto(
                                (int)c.Space.Row,
                                (int)c.Space.Bay,
                                (int)c.Space.Tier
                            )
                        )
                    ).ToList();

                    return new CargoManifestDto(
                        id: m.Id.AsString(),
                        description: m.ToString(),
                        cargoType: cargoType,
                        containers: containers
                    );
                })
                .ToList();

            return new VesselVisitDto(
                id: v.Id.AsString(),
                etaUtc: v.ETA,
                etdUtc: v.ETD,
                status: v.Status,
                assignedDockId: v.AssignedDock?.AsString(),
                specialRequirements: v.SpecialRequirements,
                justification: v.Justification,
                crewInfo: crewInfoDto,
                crew: crewDtos,
                manifests: manifests
            );
        }

        /// <summary>
        /// Converts a DTO into a domain value object (<see cref="CrewInformation"/>).
        /// </summary>
        private static CrewInformation ToValueObject(CrewInformationDto dto)
        {
            var members = dto.CrewMembers
                .Select(m => new CrewMember(
                    id: new CitizenId(m.CitizenId),
                    name: new Name(m.Name),
                    nationality: m.Nationality))
                .ToList();

            var officers = (dto.SecurityOfficers ?? new())
                .Select(n => new Name(n))
                .ToList();

            return CrewInformation.Create(
                captainName: dto.CaptainName,
                crewMembersNumber: dto.CrewMembersNumber,
                crewMembers: members,
                securityOfficers: officers
            );
        }

        /// <summary>
        /// Converts a <see cref="CrewInformation"/> value object into its DTO representation.
        /// </summary>
        private static CrewInformationDto FromValueObject(CrewInformation info)
        {
            return new CrewInformationDto(
                captainName: info.CaptainName,
                crewMembersNumber: info.CrewMembersNumber,
                crewMembers: info.CrewMembers
                    .Select(m => new CrewMemberDto(m.Id.AsString(), m.Name.AsString(), m.Nationality))
                    .ToList(),
                securityOfficers: info.SecurityOfficers.Select(n => n.AsString()).ToList()
            );
        }
    }
}