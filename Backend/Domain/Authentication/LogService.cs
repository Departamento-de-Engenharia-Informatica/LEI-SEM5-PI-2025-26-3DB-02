using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Domain.Logging
{
    /// <summary>
    /// Service responsible for logging all access attempts (granted or denied) 
    /// and specific authentication events (login/logout) to the persistence layer.
    /// </summary>
    public class LogService
    {
        private readonly APBA_PortManagementDbContext _db;
        private readonly IHttpContextAccessor _http;
        private readonly ILogger<LogService> _logger;

        /// <summary>
        /// Initializes a new instance of the <see cref="LogService"/> class.
        /// </summary>
        /// <param name="db">The database context for persistence.</param>
        /// <param name="http">The HTTP context accessor to retrieve client IP address.</param>
        /// <param name="logger">The logger service to output logs to the console/system journal.</param>
        public LogService(
            APBA_PortManagementDbContext db,
            IHttpContextAccessor http,
            ILogger<LogService> logger) // ILogger is now injected
        {
            _db = db;
            _http = http;
            _logger = logger;
        }

        /// <summary>
        /// Creates a new AccessLog entry and saves it to the database, while also writing it to the system log.
        /// </summary>
        /// <param name="userEmail">The email of the user involved in the attempt.</param>
        /// <param name="targetUrl">The URL path targeted by the user.</param>
        /// <param name="result">The outcome of the attempt ('Granted', 'Denied', 'Login', 'Logout').</param>
        /// <param name="reason">Detailed reason for the outcome.</param>
        public async Task LogAccessAttemptAsync(string? userEmail, string targetUrl, string result, string reason)
        {
            var ipAddress = _http.HttpContext?.Connection.RemoteIpAddress?.ToString();
            var timestampUtc = DateTimeOffset.UtcNow;

            string? username = null;
            if (!string.IsNullOrWhiteSpace(userEmail))
            {
                // Create Email Value Object (assuming the domain model uses it)
                var emailVo = Email.Create(userEmail);

                // Query the UserRoles table to find the corresponding Username
                var userRole = await _db.UserRoles.AsNoTracking()
                    .FirstOrDefaultAsync(u => u.Email == emailVo);

                username = userRole?.Username;
            }

            // 1. Log to STDOUT/Console (Captured by journalctl in Linux)
            // Using LogInformation ensures this log appears clearly in system logs.
            _logger.LogInformation(
                "ACCESS LOG: At {Timestamp} UTC. User '{Username}' (logged with the email:{UserEmail}) accessed {TargetUrl}. Result: {Result} | Reason: {Reason} | IP: {IpAddress}",
                timestampUtc.ToString("yyyy-MM-dd HH:mm:ss"),
                username, userEmail, targetUrl, result, reason, ipAddress);


            // 2. Log to Database (for Persistence and Reporting)
            var log = new AccessLog
            {
                Username = username,
                UserEmail = userEmail,
                TargetUrl = targetUrl,
                Result = result,
                Reason = reason,
                IpAddress = ipAddress,
                Timestamp = timestampUtc
            };

            _db.AccessLogs.Add(log);
            await _db.SaveChangesAsync();
        }

        /// <summary>
        /// Orchestrates the logging of a dock reassignment by resolving the officer's identity 
        /// from the database and persisting the change details for audit compliance.
        /// </summary>
        /// <param name="officerEmail">The email address of the authenticated officer performing the action.</param>
        /// <param name="visitId">The unique identifier of the vessel visit targeted for reassignment.</param>
        /// <param name="vesselImo">The vessel's IMO number for simplified search and reporting.</param>
        /// <param name="oldDock">The identifier of the source dock (pre-rebalance).</param>
        /// <param name="newDock">The identifier of the destination dock (post-rebalance).</param>
        /// <param name="reason">The technical justification for the reallocation.</param>
        /// <returns>A task representing the asynchronous operation.</returns>
        /// <remarks>
        /// This method performs a dual lookup: first to retrieve the human-readable username 
        /// and second to capture the internal GUID (OfficerId) to maintain relational integrity 
        /// within the audit logs.
        /// </remarks>
        public async Task LogReassignmentAsync(string officerEmail, string visitId, string vesselImo, string oldDock,
            string newDock, string reason)
        {
            // Capture the remote IP address for security auditing
            var ipAddress = _http.HttpContext?.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            var emailVo = Email.Create(officerEmail);

            // 1. Resolve the Officer's Username from the UserRoles table
            var userRole = await _db.UserRoles.AsNoTracking()
                .FirstOrDefaultAsync(u => u.Email == emailVo);
            var username = userRole?.Username ?? officerEmail;

            // 2. Resolve the internal Unique ID (OfficerId) from the User database
            // Note: Ensure the 'Users' table is correctly referenced in your DbContext
            var userEntity = await _db.UserRoles.AsNoTracking()
                .FirstOrDefaultAsync(u => u.Email == emailVo);

            // Fallback to "Unknown" if the user record cannot be matched
            var officerId = userEntity?.Id.ToString() ?? "Unknown";

            // 3. Construct the persistent rebalance log entry
            var log = new RebalanceLog
            {
                OfficerId = officerId,
                OfficerUsername = username,
                VisitId = visitId,
                VesselImo = vesselImo,
                OriginalDockId = oldDock,
                UpdatedDockId = newDock,
                Reason = reason,
                IpAddress = ipAddress
            };

            // 4. Persist to database
            _db.RebalanceLogs.Add(log);

            // 5. Output to structured system logs (useful for ELK/CloudWatch monitoring)
            _logger.LogInformation(
                "REBALANCE LOG: Officer {OfficerName} with User ID: {OfficerID} moved Visit {Visit} from {OldDock} to {NewDock}. Reason: {Reason}",
                username, officerId, visitId, oldDock, newDock, reason);

            await _db.SaveChangesAsync();
        }
    }
}