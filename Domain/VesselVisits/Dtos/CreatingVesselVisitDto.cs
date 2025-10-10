using APBA_PortManagementAPI.Domain.CargoManifests;

namespace APBA_PortManagementAPI.Domain.VesselVisits.Dtos
{
    /// <summary>
    /// Write model used to create a new vessel visit (POST).
    /// </summary>
    public class CreatingVesselVisitDto
    {
        /// <summary>Visit ID (StringId&lt;VesselVisit&gt; as string).</summary>
        public string Id { get; set; }

        /// <summary>ETA (UTC).</summary>
        public DateTime EtaUtc { get; set; }

        /// <summary>ETD (UTC).</summary>
        public DateTime EtdUtc { get; set; }

        /// <summary>Optional special requirements.</summary>
        public string? SpecialRequirements { get; set; }

        /// <summary>Optional initial crew summary.</summary>
        public CrewInformationDto? CrewInfo { get; set; }

        /// <summary>Optional initial crew members.</summary>
        public List<CrewMemberDto>? Crew { get; set; }

        /// <summary>Optional initial manifests (by ID and flags).</summary>
        public List<CargoManifestDto>? Manifests { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingVesselVisitDto"/> class.
        /// </summary>
        /// <param name="id"></param>
        /// <param name="etaUtc"></param>
        /// <param name="etdUtc"></param>
        /// <param name="specialRequirements"></param>
        /// <param name="crewInfo"></param>
        /// <param name="crew"></param>
        /// <param name="manifests"></param>
        /// <exception cref="ArgumentNullException"></exception>
        public CreatingVesselVisitDto(
            string id,
            DateTime etaUtc,
            DateTime etdUtc,
            string? specialRequirements = null,
            CrewInformationDto? crewInfo = null,
            List<CrewMemberDto>? crew = null,
            List<CargoManifestDto>? manifests = null)
        {
            if (string.IsNullOrWhiteSpace(id)) throw new ArgumentNullException(nameof(id));
            Id = id;
            EtaUtc = etaUtc;
            EtdUtc = etdUtc;
            SpecialRequirements = specialRequirements;
            CrewInfo = crewInfo;
            Crew = crew;
            Manifests = manifests;
        }
    }
}