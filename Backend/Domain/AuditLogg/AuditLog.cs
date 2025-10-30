using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.AuditLogg
{
    public sealed class AuditLog : IAggregateRoot<StringId<AuditLog>>
    {
        public StringId<AuditLog> Id { get; set; }
        
        public string VisitId { get; set; } = null!;
        public string OfficerId { get; set; } = null!;
        public string Decision { get; set; } = null!;
        public DateTime Timestamp { get; set; }
        
        public AuditLog()
        {
            Id = new StringId<AuditLog>("LOG-" + Guid.NewGuid().ToString("N"));
        }
    }
}