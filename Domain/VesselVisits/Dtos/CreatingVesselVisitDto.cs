using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;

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

        /// <summary>Assigned dock ID (when Approved); null otherwise.</summary>
        public string AssignedDockId { get; set; }

        /// <summary>Optional initial crew summary.</summary>
        public CrewInformationDto? CrewInfo { get; set; }
        
        /// <summary>Optional initial manifests (by ID and flags).</summary>
        public List<CargoManifestDto>? Manifests { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingVesselVisitDto"/> class.
        /// </summary>
        /// <param name="id"></param>
        /// <param name="etaUtc"></param>
        /// <param name="etdUtc"></param>
        /// <param name="assignedDockId"></param>
        /// <param name="crewInfo"></param>
        /// <param name="manifests"></param>
        /// <exception cref="ArgumentNullException"></exception>
        public CreatingVesselVisitDto(
            string id,
            DateTime etaUtc,
            DateTime etdUtc,
            string assignedDockId,
            CrewInformationDto? crewInfo = null,
            List<CargoManifestDto>? manifests = null)
        {
            if (string.IsNullOrWhiteSpace(id)) throw new ArgumentNullException(nameof(id));
            Id = id;
            EtaUtc = etaUtc;
            EtdUtc = etdUtc;
            AssignedDockId = assignedDockId;
            CrewInfo = crewInfo;
            Manifests = manifests;
        }
    }
}