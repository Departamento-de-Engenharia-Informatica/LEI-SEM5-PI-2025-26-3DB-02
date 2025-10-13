using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Domain.VesselVisits.Dtos;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    public class VesselVisitService
    {
        private readonly IVesselVisitRepository _repository;
        private readonly IUnitOfWork _unitOfWork;

        public VesselVisitService(IUnitOfWork unitOfWork, IVesselVisitRepository repository)
        {
            _unitOfWork = unitOfWork;
            _repository = repository;
        }

        public async Task<List<VesselVisitDto>> GetAllAsync()
        {
            var visits = await _repository.GetAllAsync();
            
            return visits.ConvertAll(visit => new VesselVisitDto(
                visit.Id.Value,
                visit.ETA,
                visit.ETD,
                visit.Status,
                visit.AssignedDock,
                visit.Justification,
                visit.CrewInformation is not null
                    ? new CrewInformationDto(
                        visit.CrewInformation.CaptainName,
                        visit.CrewInformation.CrewMembersNumber,
                        visit.CrewInformation.CrewMembers
                            .Select(cm => new CrewMemberDto(cm.Id.AsString(), cm.Name, cm.Nationality))
                            .ToList(),
                        visit.CrewInformation.SecurityOfficers
                    )
                    : null,
                visit.CargoManifests
                    .Select(m => new CargoManifestDto(m.Id.AsString(), m.Description, m.CargoType))
                    .ToList()
            ));
        }

        public async Task<VesselVisitDto?> GetByIdAsync(StringId<VesselVisit> id)
        {
            var visit = await _repository.GetByIdAsync(id);
            if (visit == null) return null;

            return new VesselVisitDto(
                visit.Id.Value,
                visit.ETA,
                visit.ETD,
                visit.Status,
                visit.AssignedDock,
                visit.Justification,
                visit.CrewInformation is not null
                    ? new CrewInformationDto(
                        visit.CrewInformation.CaptainName,
                        visit.CrewInformation.CrewMembersNumber,
                        visit.CrewInformation.CrewMembers
                            .Select(cm => new CrewMemberDto(cm.Id.AsString(), cm.Name, cm.Nationality))
                            .ToList(),
                        visit.CrewInformation.SecurityOfficers
                    )
                    : null,
                visit.CargoManifests
                    .Select(m => new CargoManifestDto(m.Id.AsString(), m.Description, m.CargoType))
                    .ToList()
            );
        }

        public async Task<VesselVisitDto> AddAsync(CreatingVesselVisitDto dto)
        {
            CrewInformation? crewInfo = dto.CrewInfo is not null
                ? CrewInformation.Create(
                    dto.CrewInfo.CaptainName,
                    dto.CrewInfo.CrewMembersNumber,
                    dto.CrewInfo.CrewMembers.Select(cm => new CrewMember(
                        new CitizenId(cm.CitizenId),
                        cm.Name,
                        cm.Nationality
                    )).ToList(),
                    dto.CrewInfo.SecurityOfficers
                )
                : null;
            
            var manifests = dto.Manifests?.Select(m => new CargoManifest(
                new StringId<CargoManifest>(m.Id),
                m.Description,
                m.CargoType
            )).ToList() ?? new List<CargoManifest>();

            StringId<Dock>? assignedDock = new StringId<Dock>(dto.AssignedDockId);
            
            var visit = new VesselVisit(
                new StringId<VesselVisit>(dto.Id),
                dto.EtaUtc,
                dto.EtdUtc,
                assignedDock,
                crewInfo,
                manifests
            );
            

            await _repository.AddAsync(visit);
            await _unitOfWork.CommitAsync();

            return new VesselVisitDto(
                visit.Id.Value,
                visit.ETA,
                visit.ETD,
                visit.Status,
                visit.AssignedDock,
                visit.Justification,
                new CrewInformationDto(
                        visit.CrewInformation.CaptainName,
                        visit.CrewInformation.CrewMembersNumber,
                        visit.CrewInformation.CrewMembers
                            .Select(cm => new CrewMemberDto(cm.Id.AsString(), cm.Name, cm.Nationality))
                            .ToList(),
                        visit.CrewInformation.SecurityOfficers
                    ),
                visit.CargoManifests
                    .Select(m => new CargoManifestDto(m.Id.AsString(), m.Description, m.CargoType))
                    .ToList()
            );
        }

        public async Task<VesselVisitDto?> DeleteAsync(string id)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit == null) return null;

            _repository.Remove(visit);
            await _unitOfWork.CommitAsync();

            return new VesselVisitDto(
                visit.Id.Value,
                visit.ETA,
                visit.ETD,
                visit.Status,
                visit.AssignedDock,
                visit.Justification,
                new CrewInformationDto(
                        visit.CrewInformation.CaptainName,
                        visit.CrewInformation.CrewMembersNumber,
                        visit.CrewInformation.CrewMembers
                            .Select(cm => new CrewMemberDto(cm.Id.AsString(), cm.Name, cm.Nationality))
                            .ToList(),
                        visit.CrewInformation.SecurityOfficers
                    ),
                visit.CargoManifests
                    .Select(m => new CargoManifestDto(m.Id.AsString(), m.Description, m.CargoType))
                    .ToList()
            );
        }

        public async Task<VesselVisitDto?> SubmitAsync(string id)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit == null) return null;

            visit.Submit();
            await _unitOfWork.CommitAsync();

            return new VesselVisitDto(
                visit.Id.Value,
                visit.ETA,
                visit.ETD,
                visit.Status,
                visit.AssignedDock,
                visit.Justification,
                new CrewInformationDto(
                        visit.CrewInformation.CaptainName,
                        visit.CrewInformation.CrewMembersNumber,
                        visit.CrewInformation.CrewMembers
                            .Select(cm => new CrewMemberDto(cm.Id.AsString(), cm.Name, cm.Nationality))
                            .ToList(),
                        visit.CrewInformation.SecurityOfficers
                    ),
                visit.CargoManifests
                    .Select(m => new CargoManifestDto(m.Id.AsString(), m.Description, m.CargoType))
                    .ToList()
            );
        }

        public async Task<VesselVisitDto?> ApproveAsync(string id, string dockId)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit == null) return null;

            visit.Approve(new StringId<Dock>(dockId));
            await _unitOfWork.CommitAsync();

            return new VesselVisitDto(
                visit.Id.Value,
                visit.ETA,
                visit.ETD,
                visit.Status,
                visit.AssignedDock,
                visit.Justification,
                new CrewInformationDto(
                        visit.CrewInformation.CaptainName,
                        visit.CrewInformation.CrewMembersNumber,
                        visit.CrewInformation.CrewMembers
                            .Select(cm => new CrewMemberDto(cm.Id.AsString(), cm.Name, cm.Nationality))
                            .ToList(),
                        visit.CrewInformation.SecurityOfficers
                    ),
                visit.CargoManifests
                    .Select(m => new CargoManifestDto(m.Id.AsString(), m.Description, m.CargoType))
                    .ToList()
            );
        }

        public async Task<VesselVisitDto?> RejectAsync(string id, string justification)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit == null) return null;

            visit.Reject(justification);
            await _unitOfWork.CommitAsync();

            return new VesselVisitDto(
                visit.Id.Value,
                visit.ETA,
                visit.ETD,
                visit.Status,
                visit.AssignedDock,
                visit.Justification,
                new CrewInformationDto(
                        visit.CrewInformation.CaptainName,
                        visit.CrewInformation.CrewMembersNumber,
                        visit.CrewInformation.CrewMembers
                            .Select(cm => new CrewMemberDto(cm.Id.AsString(), cm.Name, cm.Nationality))
                            .ToList(),
                        visit.CrewInformation.SecurityOfficers
                    ),
                visit.CargoManifests
                    .Select(m => new CargoManifestDto(m.Id.AsString(), m.Description, m.CargoType))
                    .ToList()
            );
        }

        public async Task<VesselVisitDto?> CancelAsync(string id, string? reason)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit == null) return null;

            visit.Cancel(reason);
            await _unitOfWork.CommitAsync();

            return new VesselVisitDto(
                visit.Id.Value,
                visit.ETA,
                visit.ETD,
                visit.Status,
                visit.AssignedDock,
                visit.Justification,
                new CrewInformationDto(
                        visit.CrewInformation.CaptainName,
                        visit.CrewInformation.CrewMembersNumber,
                        visit.CrewInformation.CrewMembers
                            .Select(cm => new CrewMemberDto(cm.Id.AsString(), cm.Name, cm.Nationality))
                            .ToList(),
                        visit.CrewInformation.SecurityOfficers
                    ),
                visit.CargoManifests
                    .Select(m => new CargoManifestDto(m.Id.AsString(), m.Description, m.CargoType))
                    .ToList()
            );
        }
    }
}
