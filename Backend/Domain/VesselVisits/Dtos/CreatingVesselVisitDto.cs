using APBA_PortManagementAPI.Backend.Domain.CargoManifests;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos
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
        
        /// <summary> Optional planned unloading duration in minutes (must be &gt;= 0 if provided).</summary>
        public int? UnloadingMinutes { get; set; }

        /// <summary> Optional planned loading duration in minutes (must be &gt;= 0 if provided).</summary>
        public int? LoadingMinutes { get; set; }

        /// <summary>Assigned dock ID (when Approved); null otherwise.</summary>
        public string AssignedDockId { get; set; }

        /// <summary>The Id of the Shipping Agent Representative which submits this Vessel Visit.</summary>
        public string RepresentativeId { get; set; }

        /// <summary>Optional initial crew summary.</summary>
        public CrewInformationDto? CrewInfo { get; set; }

        /// <summary>Optional initial manifests (by ID and flags).</summary>
        public List<CargoManifestDto>? Manifests { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingVesselVisitDto"/> class.
        /// </summary>
        public CreatingVesselVisitDto(
            string id,
            DateTime etaUtc,
            DateTime etdUtc,
            string assignedDockId,
            string representativeId,
            CrewInformationDto? crewInfo = null,
            List<CargoManifestDto>? manifests = null,
            int? unloadingMinutes = null,
            int? loadingMinutes = null)
        {
            if (string.IsNullOrWhiteSpace(id)) throw new ArgumentNullException(nameof(id));
            if (unloadingMinutes is < 0) throw new ArgumentOutOfRangeException(nameof(unloadingMinutes));
            if (loadingMinutes is < 0) throw new ArgumentOutOfRangeException(nameof(loadingMinutes));

            Id = id;
            EtaUtc = etaUtc;
            EtdUtc = etdUtc;
            AssignedDockId = assignedDockId;
            RepresentativeId = representativeId;
            CrewInfo = crewInfo;
            Manifests = manifests;
            UnloadingMinutes = unloadingMinutes;
            LoadingMinutes = loadingMinutes;
        }
    }
}