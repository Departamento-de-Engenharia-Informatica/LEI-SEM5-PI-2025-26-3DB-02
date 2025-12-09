using System.Net;
using APBA_PortManagementAPI.Backend.Domain.Notifications;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Domain.Documents
{
    /// <summary>
    /// Service responsible for managing legal documents (Privacy Policy, Consent Forms) 
    /// and handling personalized mass notifications upon updates.
    /// </summary>
    public class DocumentService
    {
        private readonly APBA_PortManagementDbContext _db;
        private readonly IEmailSender _email;
        private readonly ILogger<DocumentService> _logger;
        private readonly string _apiBaseUrl;

        /// <summary>
        /// Initializes a new instance of the <see cref="DocumentService"/>.
        /// Configures the API base URL based on the hosting environment.
        /// </summary>
        /// <param name="db">The database context.</param>
        /// <param name="email">The email sender service.</param>
        /// <param name="logger">The logger service.</param>
        /// <param name="configuration">The application configuration properties.</param>
        public DocumentService(
            APBA_PortManagementDbContext db, 
            IEmailSender email, 
            ILogger<DocumentService> logger,
            IConfiguration configuration)
        {
            _db = db ?? throw new ArgumentNullException(nameof(db));
            _email = email ?? throw new ArgumentNullException(nameof(email));
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
            
            var env = configuration["ASPNETCORE_ENVIRONMENT"];
            var isDevelopment = string.Equals(env, "Development", StringComparison.OrdinalIgnoreCase);

            _apiBaseUrl = isDevelopment ? "https://localhost:7096" :
                "https://vs1029.dei.isep.ipp.pt";
            _apiBaseUrl = _apiBaseUrl.TrimEnd('/');
        }

        // --------- Commands ---------

        /// <summary>
        /// Uploads a new version of a specific document type.
        /// Automatically calculates the next version number based on the existing history.
        /// </summary>
        /// <param name="type">The type of document (Privacy or Consent).</param>
        /// <param name="fileName">The name of the file being uploaded.</param>
        /// <param name="fileBytes">The binary content of the PDF file.</param>
        public async Task UploadNewVersionAsync(DocumentType type, string fileName, byte[] fileBytes)
        {
            var currentMaxVersion = await _db.LegalDocuments
                .Where(d => d.Type == type)
                .MaxAsync(d => (int?)d.Version) ?? 0;

            int newVersionNumber = currentMaxVersion + 1;

            var newDocument = new LegalDocument
            {
                Type = type,
                Version = newVersionNumber,
                Name = fileName, 
                Content = fileBytes,
                CreatedAtUtc = DateTimeOffset.UtcNow,
                ContentType = "application/pdf"
            };

            _db.LegalDocuments.Add(newDocument);
            await _db.SaveChangesAsync();
        }

        /// <summary>
        /// Notifies all active users via email about a document update.
        /// Includes the user's username, document version, and detailed information.
        /// </summary>
        /// <param name="type">The type of document that was updated.</param>
        public async Task NotifyUsersOfUpdateAsync(DocumentType type)
        {
            try
            {
                var latestDoc = await GetLatestDocumentAsync(type);
                if (latestDoc == null) return;

                var activeUsers = await _db.UserRoles
                    .AsNoTracking()
                    .Where(u => u.IsActive && u.Email != null)
                    .Select(u => new { Email = u.Email.Address, u.Username }) 
                    .ToListAsync();

                if (!activeUsers.Any()) return;
                
                string subject;
                string messageTitle;
                string mainBodyText;
                
                var urlSlug = type == DocumentType.PrivacyPolicy ? "privacy" : "consent";
                var downloadUrl = $"{_apiBaseUrl}/api/Document/{urlSlug}";

                switch (type)
                {
                    case DocumentType.PrivacyPolicy:
                        subject = $"Important: Privacy Policy Update (v{latestDoc.Version})";
                        messageTitle = "Privacy Policy Updated";
                        mainBodyText = $@"
                            <p>We are committed to maintaining the trust and confidence of our users. As part of this commitment, we have updated our <strong>Privacy Policy</strong> to version <strong>{latestDoc.Version}</strong>.</p>
                            <p>This update reflects our ongoing transparency regarding how we collect, use, and protect your personal data within the APBA SmartPort ecosystem. We encourage you to read the document carefully to understand your rights and our obligations.</p>
                            <p>The new file, named <em>{WebUtility.HtmlEncode(latestDoc.Name)}</em>, is now effective immediately.</p>";
                        break;

                    case DocumentType.ConsentForm:
                        subject = $"Action Required: New Consent Form (v{latestDoc.Version})";
                        messageTitle = "Consent Form Updated";
                        mainBodyText = $@"
                            <p>We would like to inform you that the <strong>User Consent Form</strong> for the APBA SmartPort platform has been modified. The new version is <strong>{latestDoc.Version}</strong>.</p>
                            <p>These changes ensure that we remain compliant with the latest operational requirements and safety standards. It is crucial that all active users are aware of the new terms governing the usage of the port management system.</p>
                            <p>Please download the document <em>{WebUtility.HtmlEncode(latestDoc.Name)}</em> below and review the changes at your earliest convenience.</p>";
                        break;

                    default:
                        subject = "Document Update Notification";
                        messageTitle = "Legal Document Updated";
                        mainBodyText = $"<p>A legal document (v{latestDoc.Version}) has been updated on the platform. Please check the website for details.</p>";
                        break;
                }
                
                foreach (var user in activeUsers)
                {
                    try
                    {
                        var htmlContent = GeneratePersonalizedEmailHtml(
                            user.Username, 
                            messageTitle, 
                            mainBodyText, 
                            downloadUrl
                        );

                        await _email.SendAsync(user.Email, subject, htmlContent);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError("Failed to send notification to {Email}: {ExMessage}", user.Email, ex.Message);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError("Critical error in mass notification: {ExMessage}", ex.Message);
            }
        }

        // --------- Queries ---------

        /// <summary>
        /// Retrieves the latest (most recent) version of a specific document type.
        /// </summary>
        /// <param name="type">The type of document to retrieve.</param>
        /// <returns>The most recent LegalDocument entity, or null if none exist.</returns>
        public async Task<LegalDocument?> GetLatestDocumentAsync(DocumentType type)
        {
            return await _db.LegalDocuments
                .AsNoTracking()
                .Where(d => d.Type == type)
                .OrderByDescending(d => d.Version)
                .FirstOrDefaultAsync();
        }

        // --------- Private Helper (HTML Template) ---------

        /// <summary>
        /// Generates the HTML content for the email, matching the visual style of the application.
        /// Injects the specific username, title, body content, and download link.
        /// </summary>
        /// <param name="username">The username of the recipient.</param>
        /// <param name="title">The title of the email/card.</param>
        /// <param name="bodyHtmlContent">The main HTML content of the message.</param>
        /// <param name="downloadUrl">The URL for the download button.</param>
        /// <returns>A string containing the full HTML email.</returns>
        private string GeneratePersonalizedEmailHtml(string username, string title, string bodyHtmlContent, string downloadUrl)
        {
            var year = DateTime.UtcNow.Year;
            // Codifica o username para evitar que caracteres estranhos partam o HTML
            var safeUsername = string.IsNullOrWhiteSpace(username) ? "" : $" {WebUtility.HtmlEncode(username)}";
            var safeUrl = WebUtility.HtmlEncode(downloadUrl);

            return $@"<!doctype html>
<html lang=""en"">
<head>
  <meta charset=""utf-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1"">
  <title>{title}</title>
  <style>
    /* Dark mode fallback */
    @media (prefers-color-scheme: dark) {{
      body {{ background:#0b1020 !important; }}
    }}
  </style>
</head>
<body style=""margin:0;padding:0;background:#f3f4f6;"">
  <table role=""presentation"" cellpadding=""0"" cellspacing=""0"" width=""100%""
         style=""background:#f3f4f6;margin:0;padding:24px 0;"">
    <tr>
      <td align=""center"" style=""padding:0 12px;"">
        <table role=""presentation"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""max-width:600px;background:#ffffff;border-radius:12px;border:1px solid #e5e7eb;box-shadow:0 8px 24px rgba(0,0,0,.06);"">
          
          <tr>
            <td align=""center"" style=""padding:28px 28px 8px 28px;"">
              <div style=""font-size:28px;line-height:1.2"">📜</div>
              <h1 style=""margin:12px 0 0 0;font-family:Segoe UI,Roboto,Arial,sans-serif;font-size:20px;line-height:1.4;color:#111827;font-weight:700;"">
                {WebUtility.HtmlEncode(title)}
              </h1>
              <p style=""margin:8px 0 0 0;font-family:Segoe UI,Roboto,Arial,sans-serif;font-size:14px;color:#6b7280;"">
                APBA Port Management
              </p>
            </td>
          </tr>

          <tr>
            <td style=""padding:20px 28px 0 28px;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#374151;font-size:15px;line-height:1.6;"">
              <p style=""margin:0 0 12px 0;"">Hello<strong>{safeUsername}</strong>,</p>
              
              {bodyHtmlContent}

            </td>
          </tr>

          <tr>
            <td align=""center"" style=""padding:12px 28px 20px 28px;"">
              <a href=""{downloadUrl}"" target=""_blank""
                 style=""display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;
                        font-family:Segoe UI,Roboto,Arial,sans-serif;font-size:15px;font-weight:600;
                        padding:12px 20px;border-radius:10px;border:1px solid #1e40af;"">
                📥 Download Document (PDF)
              </a>
            </td>
          </tr>

          <tr>
            <td style=""padding:0 28px 16px 28px;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#6b7280;font-size:12px;line-height:1.6;"">
              <p style=""margin:0 0 6px 0;"">If the button doesn’t work, you can copy and paste this link into your browser:</p>
              <p style=""word-break:break-all;margin:0;""><a href=""{downloadUrl}"" style=""color:#2563eb;text-decoration:underline;"">{safeUrl}</a></p>
            </td>
          </tr>

          <tr>
            <td style=""padding:8px 28px 8px 28px;"">
              <hr style=""border:none;border-top:1px solid #e5e7eb;margin:0;"">
            </td>
          </tr>

          <tr>
            <td style=""padding:12px 28px 28px 28px;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#6b7280;font-size:12px;line-height:1.6;"">
              <p style=""margin:0;"">
                Need help? Contact support at
                <a href=""mailto:support@apba.pt"" style=""color:#2563eb;text-decoration:underline;"">support@apba.pt</a>.
              </p>
            </td>
          </tr>
        </table>

        <div style=""max-width:600px;margin:12px auto 0 auto;text-align:center;
                    font-family:Segoe UI,Roboto,Arial,sans-serif;font-size:11px;color:#9ca3af;"">
          © {year} APBA Port Management • All rights reserved
        </div>
      </td>
    </tr>
  </table>
</body>
</html>";
        }
    }
}