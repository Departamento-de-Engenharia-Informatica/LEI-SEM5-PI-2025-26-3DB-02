using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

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
        public StringId<Dock> AssignedDockId { get; set; }
        
        /// <summary>
        /// The Id of the Shipping Agent Representative which submits this Vessel Vis
        /// </summary>
        public string  RepresentativeId { get; set; }
        
        /// <summary>
        /// Vessel assigned
        /// </summary>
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
        /// <param name="id"></param>
        /// <param name="etaUtc"></param>
        /// <param name="etdUtc"></param>
        /// <param name="status"></param>
        /// <param name="assignedDockId"></param>
        /// <param name="representativeId"></param>
        /// <param name="vesselId"></param>
        /// <param name="justification"></param>
        /// <param name="crewInfo"></param>
        /// <param name="manifests"></param>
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
            List<CargoManifestDto>? manifests = null)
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
        }
    }
}
