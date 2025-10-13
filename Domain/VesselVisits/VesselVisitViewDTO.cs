namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Data Transfer Object (DTO) used to present a simplified summary of a Vessel Visit.
    /// </summary>
    public class VesselVisitViewDto
    {
        /// <summary>Vessel Visit identifier.</summary>
        public string Id { get; }

        /// <summary>Current workflow status (IN_PROGRESS, SUBMITTED, APPROVED, etc.).</summary>
        public string Status { get; }

        /// <summary>Operational notes or special requirements.</summary>
        public string? SpecialRequirements { get; }

        /// <summary>Total number of cargo manifests linked to the visit.</summary>
        public int Manifests { get; }

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisitViewDto"/> class.
        /// </summary>
        public VesselVisitViewDto(string id, string status, string? specialRequirements, int manifests)
        {
            Id = id;
            Status = status;
            SpecialRequirements = specialRequirements;
            Manifests = manifests;
        }
    }
}