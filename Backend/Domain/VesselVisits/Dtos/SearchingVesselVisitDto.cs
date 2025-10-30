using APBA_PortManagementAPI.Backend.Domain.Enums;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos
{
    /// <summary>
    /// Data Transfer Object used to filter and paginate Vessel Visit searches.
    /// </summary>
    public sealed class SearchingVesselVisitDto
    {
        /// <summary>
        /// Identifier of the representative performing the query (required).
        /// </summary>
        public string CallerRepId { get; set; } = default!;
        
        /// <summary>
        /// Optional IMO number of the vessel to filter by.
        /// </summary>
        public string? VesselImo { get; set; }
        
        /// <summary>
        /// Optional status filter for the vessel visit (e.g., Pending, Approved, InProgress).
        /// </summary>
        public Status? Status { get; set; }
        
        /// <summary>
        /// Optional representative identifier to filter visits submitted by a specific rep.
        /// </summary>
        public string? RepresentativeId { get; set; }
        
        /// <summary>
        /// Optional lower bound for ETA (Estimated Time of Arrival) in UTC.
        /// </summary>
        public DateTime? FromEtaUtc { get; set; }
        
        /// <summary>
        /// Optional upper bound for ETA (Estimated Time of Arrival) in UTC.
        /// </summary>
        public DateTime? ToEtaUtc { get; set; }
        
        /// <summary>
        /// Optional lower bound for ETD (Estimated Time of Departure) in UTC.
        /// </summary>
        public DateTime? FromEtdUtc { get; set; }
        
        /// <summary>
        /// Optional upper bound for ETD (Estimated Time of Departure) in UTC.
        /// </summary>
        public DateTime? ToEtdUtc { get; set; }
    }

}