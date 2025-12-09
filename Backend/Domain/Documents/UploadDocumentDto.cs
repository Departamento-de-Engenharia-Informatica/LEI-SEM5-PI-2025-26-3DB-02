namespace APBA_PortManagementAPI.Backend.Domain.Documents.Dtos
{
    /// <summary>
    /// Data Transfer Object for uploading legal documents.
    /// This bundles the file and its metadata for multipart/form-data requests.
    /// </summary>
    public class UploadDocumentDto
    {
        /// <summary>
        /// The type of document (e.g., "privacy", "consent").
        /// </summary>
        public string DocType { get; set; }

        /// <summary>
        /// A custom name for this version (optional).
        /// </summary>
        public string? DocName { get; set; }

        /// <summary>
        /// The PDF file itself.
        /// </summary>
        public IFormFile File { get; set; }
    }
}