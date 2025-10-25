using System;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.AuditLogg
{
    /// <summary>
    /// Service for logging audit entries related to vessel visit decisions.
    /// Uses Unit of Work for transactional consistency.
    /// </summary>
    public class AuditLoggerService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IAuditLogRepository _auditLogRepository;

        /// <summary>
        /// Initializes a new instance of <see cref="AuditLoggerService"/>.
        /// </summary>
        /// <param name="unitOfWork">Unit of work for committing transactions.</param>
        /// <param name="auditLogRepository">Repository for managing <see cref="AuditLog"/> entities.</param>
        public AuditLoggerService(IUnitOfWork unitOfWork, IAuditLogRepository auditLogRepository)
        {
            _unitOfWork = unitOfWork;
            _auditLogRepository = auditLogRepository;
        }

        /// <summary>
        /// Logs a vessel visit decision for auditing purposes.
        /// </summary>
        /// <param name="visitId">ID of the vessel visit.</param>
        /// <param name="officerId">ID of the officer making the decision.</param>
        /// <param name="decision">Decision outcome (e.g., "Approved", "Rejected").</param>
        /// <param name="timestamp">Timestamp of the decision.</param>
        public async Task LogDecisionAsync(string visitId, string officerId, string decision, DateTime timestamp)
        {
            var auditLog = new AuditLog
            {
                VisitId = visitId,
                OfficerId = officerId,
                Decision = decision,
                Timestamp = timestamp
            };

            await _auditLogRepository.AddAsync(auditLog);
            await _unitOfWork.CommitAsync();
        }
    }
}