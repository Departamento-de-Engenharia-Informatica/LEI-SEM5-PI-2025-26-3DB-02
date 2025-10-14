using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselVisits.Dtos;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Maps between VesselVisit domain objects and DTOs.
    /// </summary>
    public static class VesselVisitMapper
    {
        // Domain -> DTO

        /// <summary>
        /// Converts a VesselVisit to a VesselVisitDto.
        /// </summary>
        public static VesselVisitDto ToDto(this VesselVisit v) =>
            new(
                v.Id.EntityID,
                v.ETA,
                v.ETD,
                v.Status,
                v.AssignedDock,
                v.Justification,
                v.CrewInformation?.ToDto(),
                v.CargoManifests.Select(m => m.ToDto()).ToList()
            );

        /// <summary>
        /// Converts a list of VesselVisit to a list of VesselVisitDto.
        /// </summary>
        public static List<VesselVisitDto> ToDtoList(this IEnumerable<VesselVisit> visits) =>
            visits.Select(ToDto).ToList();

        // DTO -> Domain (creating)

        /// <summary>
        /// Creates a VesselVisit from a CreatingVesselVisitDto.
        /// </summary>
        public static VesselVisit FromCreatingDto(this CreatingVesselVisitDto dto)
        {
            var crewInfo = dto.CrewInfo?.ToDomain();

            var manifests = dto.Manifests?
                .Select(m => new CargoManifest(
                    new StringId<CargoManifest>(m.Id),
                    m.Description,
                    m.CargoType
                )).ToList() ?? new List<CargoManifest>();

            var assignedDock = new StringId<Dock>(dto.AssignedDockId);

            return new VesselVisit(
                new StringId<VesselVisit>(dto.Id),
                dto.EtaUtc,
                dto.EtdUtc,
                assignedDock,
                crewInfo,
                manifests
            );
        }

        // Nested helpers

        /// <summary>
        /// Converts CrewInformation to CrewInformationDto.
        /// </summary>
        private static CrewInformationDto ToDto(this CrewInformation c) =>
            new(
                c.CaptainName,
                c.CrewMembersNumber,
                c.CrewMembers.Select(cm => new CrewMemberDto(
                    cm.Id.AsString(),
                    cm.Name,
                    cm.Nationality
                )).ToList(),
                c.SecurityOfficers
            );

        /// <summary>
        /// Converts CreatingCrewInformationDto to CrewInformation.
        /// </summary>
        private static CrewInformation ToDomain(this CrewInformationDto dto) =>
            CrewInformation.Create(
                dto.CaptainName,
                dto.CrewMembersNumber,
                dto.CrewMembers.Select(cm => new CrewMember(
                    new CitizenId(cm.CitizenId),
                    cm.Name,
                    cm.Nationality
                )).ToList(),
                dto.SecurityOfficers
            );

        /// <summary>
        /// Converts a CargoManifest to CargoManifestDto.
        /// </summary>
        private static CargoManifestDto ToDto(this CargoManifest m) =>
            new(m.Id.AsString(), m.Description, m.CargoType);
    }
}
