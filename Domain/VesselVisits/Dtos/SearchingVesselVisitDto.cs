using APBA_PortManagementAPI.Domain.Enums;

namespace APBA_PortManagementAPI.Domain.VesselVisits.Dtos
{

    public sealed class SearchingVesselVisitDto
    {
        public string CallerRepId { get; set; } = default!;
        public string? VesselImo { get; set; }
        public Status? Status { get; set; }
        public string? RepresentativeId { get; set; }
        public DateTime? FromEtaUtc { get; set; }
        public DateTime? ToEtaUtc { get; set; }
        public DateTime? FromEtdUtc { get; set; }
        public DateTime? ToEtdUtc { get; set; }
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 50;
    }

}