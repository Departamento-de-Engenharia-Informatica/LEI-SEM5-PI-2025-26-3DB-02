namespace APBA_PortManagementAPI.Backend.Domain.Logging
{
    /// <summary>
    /// Records an attempt to access a specific feature, route, or resource.
    /// This entity supports compliance with security policies by tracking access activity.
    /// </summary>
    public class AccessLog
    {
        /// <summary>Unique identifier for the log entry.</summary>
        public Guid Id { get; set; } = Guid.NewGuid();
        
        /// <summary>Timestamp of the access attempt.</summary>
        public DateTimeOffset Timestamp { get; set; } = DateTimeOffset.UtcNow;
        
        /// <summary>The username of the authenticated user (if available).</summary>
        public string? Username { get; set; }
        
        /// <summary>The email of the authenticated user (if available).</summary>
        public string? UserEmail { get; set; }
        
        /// <summary>The URL or route path that was accessed or attempted (e.g., /app/vessel-visits/new).</summary>
        public string TargetUrl { get; set; } = null!;
        
        /// <summary>The result of the access attempt: 'Granted', 'Denied', 'Login', or 'Logout'.</summary>
        public string Result { get; set; } = null!;
        
        /// <summary>Detail regarding the access decision (e.g., 'Insufficient roles', 'Inactive account', 'User initiated logout').</summary>
        public string Reason { get; set; } = null!;

        /// <summary>The IP address of the client making the request.</summary>
        public string? IpAddress { get; set; }
    }
}