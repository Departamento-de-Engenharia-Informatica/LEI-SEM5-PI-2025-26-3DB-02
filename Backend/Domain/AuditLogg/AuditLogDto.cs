namespace APBA_PortManagementAPI.Domain.AuditLogg.Dtos
{
    public class AuditLogDto
    {
        public string VisitId { get; set; } = null!;
        public string OfficerId { get; set; } = null!;
        public string Decision { get; set; } = null!;
        public DateTime Timestamp { get; set; }
    }
}