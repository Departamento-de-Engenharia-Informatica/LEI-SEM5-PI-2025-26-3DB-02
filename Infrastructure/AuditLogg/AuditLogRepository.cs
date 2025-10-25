using APBA_PortManagementAPI.Domain.AuditLogg;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure.Shared;

namespace  APBA_PortManagementAPI.Infrastructure.AuditLogg
{
    /// <summary>
    /// EF Core implementation of <see cref="IAuditLogRepository"/>.
    /// Handles persistence of <see cref="AuditLog"/> entities.
    /// </summary>
    public class AuditLogRepository : BaseRepository<AuditLog, StringId<AuditLog>>, IAuditLogRepository
    {
        private readonly APBA_PortManagementDbContext _context;
        
        public AuditLogRepository(APBA_PortManagementDbContext context)
            : base(context.AuditLog)
        {
            _context = context;
        }

        /// <summary>
        /// Adds a new <see cref="AuditLog"/> entity to the DbContext.
        /// </summary>
        /// <param name="logEntry">The audit log to persist.</param>
        public async Task AddAsync(AuditLog logEntry)
        {
            await _context.AuditLog.AddAsync(logEntry);
            // Do NOT call SaveChangesAsync here — UnitOfWork handles it.
        }
    }
}