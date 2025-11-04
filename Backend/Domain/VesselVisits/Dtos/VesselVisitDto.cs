using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos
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
        
        /// <summary> Optional planned unloading duration in minutes (must be &gt;= 0 if provided).</summary>
        public int? UnloadingMinutes { get; set; }

        /// <summary> Optional planned loading duration in minutes (must be &gt;= 0 if provided).</summary>
        public int? LoadingMinutes { get; set; }

        /// <summary>Current status (InProgress, Submitted, Approved, Rejected, Cancelled).</summary>
        public Status Status { get; set; }

        /// <summary>Assigned dock ID (when Approved); null otherwise.</summary>
        public StringId<Dock> AssignedDockId { get; set; }

        /// <summary>The ID of the Shipping Agent Representative which submits this Vessel Visit</summary>
        public string RepresentativeId { get; set; }

        /// <summary>Vessel assigned</summary>
        public string VesselId { get; set; }

        /// <summary>Justification text when Rejected; otherwise null.</summary>
        public string? Justification { get; set; }

        /// <summary>Optional crew summary information.</summary>
        public CrewInformationDto? CrewInfo { get; set; }

        /// <summary>Cargo manifests attached to the visit.</summary>
        public List<CargoManifestDto> Manifests { get; set; } = new();

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisitDto"/> class.
        /// </summary>
        public VesselVisitDto(
            string id,
            DateTime etaUtc,
            DateTime etdUtc,
            Status status,
            StringId<Dock> assignedDockId,
            string representativeId,
            string vesselId,
            string? justification = null,
            CrewInformationDto? crewInfo = null,
            List<CargoManifestDto>? manifests = null,
            int? unloadingMinutes = null,
            int? loadingMinutes = null)
        {
            Id = id;
            Eta = etaUtc;
            Etd = etdUtc;
            Status = status;
            AssignedDockId = assignedDockId;
            RepresentativeId = representativeId;
            VesselId = vesselId;
            Justification = justification;
            CrewInfo = crewInfo;
            Manifests = manifests ?? new();
            UnloadingMinutes = unloadingMinutes;
            LoadingMinutes = loadingMinutes;
        }
    }
}