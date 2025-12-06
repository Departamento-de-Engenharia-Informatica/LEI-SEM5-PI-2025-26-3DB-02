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
    }
}