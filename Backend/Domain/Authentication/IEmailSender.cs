namespace APBA_PortManagementAPI.Backend.Domain.Notifications
{
    /// <summary>
    /// Defines a service responsible for sending email notifications.
    /// </summary>
    /// <remarks>
    /// This abstraction allows email delivery to be implemented using any provider,
    /// such as SMTP, SendGrid, or other third-party services.
    /// </remarks>
    public interface IEmailSender
    {
        /// <summary>
        /// Sends an email message asynchronously.
        /// </summary>
        /// <param name="toEmail">Email address of the recipient.</param>
        /// <param name="subject">Subject line of the email.</param>
        /// <param name="htmlBody">HTML content of the email body.</param>
        /// <returns>
        /// A task representing the asynchronous operation.  
        /// The task completes when the email has been successfully handed off to the email provider.
        /// </returns>
        /// <exception cref="ArgumentNullException">
        /// Thrown when any of the parameters is null or empty.
        /// </exception>
        /// <exception cref="InvalidOperationException">
        /// Thrown if the email cannot be sent due to a configuration or runtime error.
        /// </exception>
        Task SendAsync(string toEmail, string subject, string htmlBody);
    }
}