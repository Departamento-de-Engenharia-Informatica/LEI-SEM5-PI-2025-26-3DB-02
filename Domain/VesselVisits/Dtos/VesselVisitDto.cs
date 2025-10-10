using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Enums;

namespace APBA_PortManagementAPI.Domain.VesselVisits.Dtos
{
    /// <summary>
    /// Read model for a vessel visit. Used in API responses.
    /// </summary>
    public class VesselVisitDto
    {
        /// <summary>Visit ID (StringId&lt;VesselVisit&gt; as string).</summary>
        public string Id { get; set; }

        /// <summary>Estimated Time of Arrival (UTC).</summary>
        public DateTime Eta { get; set; }

        /// <summary>Estimated Time of Departure (UTC).</summary>
        public DateTime Etd { get; set; }

        /// <summary>Current status (InProgress, Submitted, Approved, Rejected, Cancelled).</summary>
        public Status Status { get; set; }

        /// <summary>Assigned dock ID (when Approved); null otherwise.</summary>
        public string? AssignedDockId { get; set; }

        /// <summary>Optional free text with special requirements.</summary>
        public string? SpecialRequirements { get; set; }

        /// <summary>Justification text when Rejected; otherwise null.</summary>
        public string? Justification { get; set; }

        /// <summary>Optional crew summary information.</summary>
        public CrewInformationDto? CrewInfo { get; set; }

        /// <summary>Registered crew members (optional list).</summary>
        public List<CrewMemberDto> Crew { get; set; } = new();

        /// <summary>Cargo manifests attached to the visit.</summary>
        public List<CargoManifestDto> Manifests { get; set; } = new();

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisitDto"/> class.
        /// </summary>
        /// <param name="id"></param>
        /// <param name="etaUtc"></param>
        /// <param name="etdUtc"></param>
        /// <param name="status"></param>
        /// <param name="assignedDockId"></param>
        /// <param name="specialRequirements"></param>
        /// <param name="justification"></param>
        /// <param name="crewInfo"></param>
        /// <param name="crew"></param>
        /// <param name="manifests"></param>
        public VesselVisitDto(
            string id,
            DateTime etaUtc,
            DateTime etdUtc,
            Status status,
            string? assignedDockId,
            string? specialRequirements,
            string? justification,
            CrewInformationDto? crewInfo,
            List<CrewMemberDto>? crew,
            List<CargoManifestDto>? manifests)
        {
            Id = id;
            Eta = etaUtc;
            Etd = etdUtc;
            Status = status;
            AssignedDockId = assignedDockId;
            SpecialRequirements = specialRequirements;
            Justification = justification;
            CrewInfo = crewInfo;
            Crew = crew ?? new();
            Manifests = manifests ?? new();
        }
    }
}