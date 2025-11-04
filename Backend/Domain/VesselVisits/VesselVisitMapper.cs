using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits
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
                v.Representative.AsString(),
                v.VesselId.AsString(),
                v.Justification,
                v.CrewInformation?.ToDto(),
                v.CargoManifests.Select(m => m.ToDto()).ToList(),
                v.UnloadingTime.HasValue ? (int?)v.UnloadingTime.Value.TotalMinutes : null,
                v.LoadingTime.HasValue   ? (int?)v.LoadingTime.Value.TotalMinutes   : null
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
        public static VesselVisit FromCreatingDto(this CreatingVesselVisitDto dto, Imo vesselImo)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var crewInfo = dto.CrewInfo?.ToDomain();

            var manifests = (dto.Manifests ?? Enumerable.Empty<CargoManifestDto>())
                .Select(mDto =>
                {
                    var manifest = new CargoManifest(
                        new StringId<CargoManifest>(mDto.Id),
                        mDto.Description,
                        mDto.CargoType
                    );

                    var containers = (mDto.Containers)
                        .Select(cDto =>
                        {
                            var space = new ContainerSpaceStruct(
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

            var assignedDock = new StringId<Dock>(dto.AssignedDockId);

            var assignedRepresentative = new CitizenId(dto.RepresentativeId);

            var visit = new VesselVisit(
                new StringId<VesselVisit>(dto.Id),
                dto.EtaUtc,
                dto.EtdUtc,
                assignedDock,
                assignedRepresentative,
                vesselImo,
                crewInfo,
                manifests
            );

            // NEW: planned durations
            if (dto.UnloadingMinutes is not null || dto.LoadingMinutes is not null)
            {
                visit.SetPlannedHandlingTimes(
                    unloading: dto.UnloadingMinutes.HasValue ? TimeSpan.FromMinutes(dto.UnloadingMinutes.Value) : null,
                    loading: dto.LoadingMinutes.HasValue ? TimeSpan.FromMinutes(dto.LoadingMinutes.Value) : null
                );
            }

            return visit;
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
                    new Name(cm.Name.FirstName, cm.Name.LastName),
                    cm.Nationality
                )).ToList(),
                (c.SecurityOfficers)
                .Select(so => new Name(so.FirstName, so.LastName))
                .ToList()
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
                    new Name(cm.Name.FirstName, cm.Name.LastName),
                    cm.Nationality
                )).ToList(),
                (dto.SecurityOfficers ?? []).Select(so => new Name(so.FirstName, so.LastName)).ToList()
            );

        /// <summary>
        /// Converts a CargoManifest to CargoManifestDto.
        /// </summary>
        private static CargoManifestDto ToDto(this CargoManifest m) =>
            new(m.Id.AsString(), m.Description, m.CargoType, m.Containers.Select(c => c.ToDto()).ToList());
    }
}