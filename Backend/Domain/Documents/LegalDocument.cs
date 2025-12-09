using System.ComponentModel.DataAnnotations;

namespace APBA_PortManagementAPI.Backend.Domain.Documents
{
    /// <summary>
    /// Represents a version of a legal document. 
    /// Multiple records can exist for the same DocumentType (history), 
    /// but only the most recent one is considered active.
    /// </summary>
    public class LegalDocument
    {
        /// <summary>
        /// Gets or sets the unique identifier for the document entry.
        /// </summary>
        [Key]
        public int Id { get; set; }

        /// <summary>
        /// The category of the document (Privacy or Consent).
        /// </summary>
        [Required]
        public DocumentType Type { get; set; }

        /// <summary>
        /// A descriptive name or version string (e.g., "Privacy Policy v2.0 - 2025").
        /// Previously "DocType", now used for display/identification purposes.
        /// </summary>
        [Required]
        [MaxLength(100)]
        public string Name { get; set; }

        /// <summary>
        /// The incremental version number for this specific DocumentType (e.g., 1, 2, 3).
        /// </summary>
        [Required]
        public int Version { get; set; }
        
        /// <summary>
        /// The binary content of the PDF.
        /// </summary>
        [Required]
        public byte[] Content { get; set; }

        /// <summary>
        /// Gets or sets the MIME type of the file content.
        /// Defaults to "application/pdf".
        /// </summary>
        [MaxLength(100)]
        public string ContentType { get; set; } = "application/pdf";

        /// <summary>
        /// The timestamp of when this specific version was uploaded.
        /// Used to determine the latest active version.
        /// </summary>
        public DateTimeOffset CreatedAtUtc { get; set; }
    }
}