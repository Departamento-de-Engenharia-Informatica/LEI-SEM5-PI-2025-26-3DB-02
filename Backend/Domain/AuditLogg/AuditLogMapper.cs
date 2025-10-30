using APBA_PortManagementAPI.Domain.AuditLogg;
using APBA_PortManagementAPI.Domain.AuditLogg.Dtos;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.AuditLogg.Mappers
{
    /// <summary>
    /// Maps between <see cref="AuditLog"/> domain entities and <see cref="AuditLogDto"/>.
    /// </summary>
    public static class AuditLogMapper
    {
        /// <summary>
        /// Maps an <see cref="AuditLog"/> to an <see cref="AuditLogDto"/>.
        /// </summary>
        public static AuditLogDto ToDto(this AuditLog log)
        {
            return new AuditLogDto
            {
                VisitId = log.VisitId,
                OfficerId = log.OfficerId,
                Decision = log.Decision,
                Timestamp = log.Timestamp
            };
        }

        /// <summary>
        /// Maps an <see cref="AuditLogDto"/> back to an <see cref="AuditLog"/> domain entity.
        /// </summary>
        public static AuditLog ToDomain(this AuditLogDto dto)
        {
            return new AuditLog
            {
                VisitId = dto.VisitId,
                OfficerId = dto.OfficerId,
                Decision = dto.Decision,
                Timestamp = dto.Timestamp
            };
        }
        
        /// <summary>
        /// Creates a new <see cref="AuditLog"/> from parameters.
        /// </summary>
        public static AuditLog CreateAuditLog(string visitId, string officerId, string decision)
        {
            return new AuditLog
            {
                Id = new StringId<AuditLog>("LOG-" + Guid.NewGuid().ToString("N")),
                VisitId = visitId,
                OfficerId = officerId,
                Decision = decision,
                Timestamp = DateTime.UtcNow
            };
        }
    }
}