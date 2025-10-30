namespace APBA_PortManagementAPI.Backend.Domain.AuditLogg
{
    public class AuditLogDto
    {
        public string VisitId { get; set; } = null!;
        public string OfficerId { get; set; } = null!;
        public string Decision { get; set; } = null!;
        public DateTime Timestamp { get; set; }
    }
}