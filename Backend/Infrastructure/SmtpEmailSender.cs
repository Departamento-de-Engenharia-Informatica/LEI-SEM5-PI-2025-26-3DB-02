using System.Net;
using System.Net.Mail;
using APBA_PortManagementAPI.Backend.Domain.Notifications;

/// <summary>
/// Email sender implementation using SMTP protocol.
/// </summary>
/// <remarks>
/// This class retrieves SMTP configuration from <see cref="IConfiguration"/> and sends
/// email messages using <see cref="SmtpClient"/>. It supports authenticated and secure
/// (SSL/TLS) delivery and is suitable for sending HTML-based emails.
/// </remarks>
public sealed class SmtpEmailSender : IEmailSender
{
    private readonly IConfiguration _config;

    /// <summary>
    /// Initializes a new <see cref="SmtpEmailSender"/> with the provided configuration.
    /// </summary>
    /// <param name="config">Configuration source used to read SMTP email settings.</param>
    /// <exception cref="ArgumentNullException">
    /// Thrown if <paramref name="config"/> is null.
    /// </exception>
    public SmtpEmailSender(IConfiguration config) =>
        _config = config ?? throw new ArgumentNullException(nameof(config));

    /// <summary>
    /// Sends an email asynchronously using SMTP protocol.
    /// </summary>
    /// <param name="toEmail">Recipient email address.</param>
    /// <param name="subject">Email subject line.</param>
    /// <param name="htmlBody">HTML content of the email body.</param>
    /// <returns>
    /// A task representing the asynchronous send operation.
    /// </returns>
    /// <exception cref="SmtpException">
    /// Thrown when an error occurs while connecting to or sending through the SMTP server.
    /// </exception>
    /// <exception cref="InvalidOperationException">
    /// Thrown when the required SMTP settings are missing or invalid.
    /// </exception>
    public async Task SendAsync(string toEmail, string subject, string htmlBody)
    {
        if (string.IsNullOrWhiteSpace(toEmail))
            throw new ArgumentNullException(nameof(toEmail), "Recipient email cannot be null or empty.");

        var host = _config["Email:Smtp:Host"]
            ?? throw new InvalidOperationException("SMTP Host is not configured.");
        var port = int.Parse(_config["Email:Smtp:Port"] ?? "587");
        var user = _config["Email:Smtp:Username"]
            ?? throw new InvalidOperationException("SMTP Username is not configured.");
        var pass = _config["Email:Smtp:Password"]
            ?? throw new InvalidOperationException("SMTP Password is not configured.");
        var from = _config["Email:From"] ?? user;

        using var smtp = new SmtpClient(host, port)
        {
            DeliveryMethod = SmtpDeliveryMethod.Network,
            UseDefaultCredentials = false,
            EnableSsl = true,
            Credentials = new NetworkCredential(user, pass)
        };

        using var mail = new MailMessage
        {
            From = new MailAddress(from),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };
        mail.To.Add(toEmail);

        await smtp.SendMailAsync(mail);
    }
}