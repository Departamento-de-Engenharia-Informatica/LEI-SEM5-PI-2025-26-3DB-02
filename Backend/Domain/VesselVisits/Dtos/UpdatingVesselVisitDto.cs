using APBA_PortManagementAPI.Backend.Domain.CargoManifests;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos
{
    /// <summary>
    /// Write model used to partially update a Vessel Visit while it is IN_PROGRESS.
    /// Only provided properties are applied; the Id and the Status are never changed here.
    /// </summary>
    public sealed class UpdatingVesselVisitDto
    {
        /// <summary>New ETA (UTC), when applicable.</summary>
        public DateTime? EtaUtc { get; set; }

        /// <summary>New ETD (UTC), when applicable.</summary>
        public DateTime? EtdUtc { get; set; }

        /// <summary>
        /// Updated crew information (optional). If provided, replaces the current value.
        /// </summary>
        public CrewInformationDto? CrewInfo { get; set; }

        /// <summary>
        /// Full replacement list of cargo manifests (optional). If provided, replaces the current set.
        /// </summary>
        public List<CargoManifestDto>? Manifests { get; set; }
    }
}