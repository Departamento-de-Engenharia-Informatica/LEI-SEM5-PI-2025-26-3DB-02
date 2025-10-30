using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.AuditLogg
{
    /// <summary>
    /// Repository interface for persisting <see cref="AuditLog"/> entities.
    /// </summary>
    public interface IAuditLogRepository : IRepository<AuditLog, StringId<AuditLog>>
    {
        /// <summary>
        /// Adds a new audit log entry to the repository.
        /// </summary>
        /// <param name="logEntry">The audit log entity to add.</param>
        Task AddAsync(AuditLog logEntry);
    }
}