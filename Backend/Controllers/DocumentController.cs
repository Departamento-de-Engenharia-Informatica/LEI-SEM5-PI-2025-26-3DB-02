using APBA_PortManagementAPI.Backend.Domain.Documents;
using APBA_PortManagementAPI.Backend.Domain.Documents.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Backend.Controllers
{
    /// <summary>
    /// API Controller responsible for managing legal documents such as Privacy Policies and Consent Forms.
    /// Allows administrators to upload new versions and public users to retrieve the latest active versions.
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class DocumentController : ControllerBase
    {
        private readonly DocumentService _documentService;
        private readonly IServiceScopeFactory _scopeFactory;

        /// <summary>
        /// Initializes a new instance of the <see cref="DocumentController"/>.
        /// </summary>
        /// <param name="documentService">The domain service for document logic.</param>
        /// <param name="scopeFactory">Factory used to create a new scope for background tasks.</param>
        public DocumentController(DocumentService documentService, IServiceScopeFactory scopeFactory)
        {
            _documentService = documentService;
            _scopeFactory = scopeFactory;
        }

        /// <summary>
        /// Helper method to parse a string input into a DocumentType enum.
        /// Accepts specific keywords ("privacy", "consent") or numeric IDs ("1", "2").
        /// </summary>
        private static bool TryParseType(string typeStr, out DocumentType result)
        {
            typeStr = typeStr.ToLower().Trim();
            switch (typeStr)
            {
                case "privacy":
                case "1":
                    result = DocumentType.PrivacyPolicy; return true;
                case "consent":
                case "2":
                    result = DocumentType.ConsentForm; return true;
                default:
                    result = default; return false;
            }
        }

        /// <summary>
        /// Uploads a new version of a legal document.
        /// Requires Administrator privileges.
        /// </summary>
        /// <remarks>
        /// This endpoint accepts a multipart/form-data request. 
        /// It saves the file to the database and triggers a background job to email all active users.
        /// </remarks>
        /// <param name="dto">The data transfer object containing the file, document type, and custom name.</param>
        /// <returns>A status message indicating the result of the upload.</returns>
        /// <response code="200">The document was uploaded successfully and notifications are being sent.</response>
        /// <response code="400">Invalid document type, file format (must be PDF), or empty file.</response>
        /// <response code="401">User is not authorized.</response>
        /// <response code="403">User does not have the Administrator role.</response>
        [HttpPost]
        [Authorize(Roles = "Administrator")]
        [Consumes("multipart/form-data")] // Explicitly tells Swagger this consumes a file upload
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<IActionResult> UploadDocument([FromForm] UploadDocumentDto dto)
        {
            // 1. Validate Document Type
            if (!TryParseType(dto.DocType, out var typeEnum))
                return BadRequest("Invalid document type. Use 'privacy' or 'consent'.");

            // 2. Validate File (Must be PDF)
            if (dto.File.Length == 0 || dto.File.ContentType != "application/pdf")
                return BadRequest("Invalid file. Only PDF files are allowed.");

            // 3. Validate Name (Use provided name or fallback to the original filename)
            var finalName = string.IsNullOrWhiteSpace(dto.DocName) ? dto.File.FileName : dto.DocName.Trim();
            
            // Ensure the name ends with .pdf for browser compatibility
            if (!finalName.ToLower().EndsWith(".pdf")) finalName += ".pdf";

            // 4. Process file stream into bytes
            using var ms = new MemoryStream();
            await dto.File.CopyToAsync(ms);
            var content = ms.ToArray();

            // 5. Call Service (Save to Database)
            await _documentService.UploadNewVersionAsync(typeEnum, finalName, content);

            // 6. Background Notification (Fire-and-forget)
            // We use Task.Run to offload the email sending so the HTTP request finishes immediately.
            _ = Task.Run(async () =>
            {
                // We must create a NEW Dependency Injection scope because the HTTP Request scope 
                // will be disposed of when the controller returns the response.
                using var scope = _scopeFactory.CreateScope();
                var svc = scope.ServiceProvider.GetRequiredService<DocumentService>();
                await svc.NotifyUsersOfUpdateAsync(typeEnum);
            });

            return Ok(new { message = $"Document '{finalName}' uploaded successfully." });
        }

        /// <summary>
        /// Retrieves the latest active version of a specific legal document (PDF).
        /// This endpoint is public (AllowAnonymous).
        /// </summary>
        /// <param name="typeStr">The type of document to retrieve (e.g., 'privacy' or 'consent').</param>
        /// <returns>The PDF file stream.</returns>
        /// <response code="200">Returns the PDF file.</response>
        /// <response code="400">Invalid document type requested.</response>
        /// <response code="404">No document version found for the specified type.</response>
        [HttpGet("{typeStr}")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(FileContentResult), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetLatestDocument(string typeStr)
        {
            if (!TryParseType(typeStr, out var docType))
                return BadRequest("Invalid document type.");

            // Gets the most recent version from the database
            var doc = await _documentService.GetLatestDocumentAsync(docType);

            if (doc == null) return NotFound("No document version found.");

            // Returns the PDF content with the correct MIME type
            return File(doc.Content, "application/pdf", doc.Name);
        }
    }
}