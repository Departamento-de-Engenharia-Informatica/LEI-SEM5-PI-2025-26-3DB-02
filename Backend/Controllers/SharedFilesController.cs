using APBA_PortManagementAPI.Backend.Domain.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace APBA_PortManagementAPI.Backend.Controllers;

    [ApiController]
    [Route("api/[controller]")]
    public class SharedFilesController : ControllerBase
    {
        private readonly string _sharedPath;
        private readonly ILogger<SharedFilesController> _logger;

        public SharedFilesController(IConfiguration config, ILogger<SharedFilesController> logger)
        {
            _sharedPath = config["SharedFolder:Path"] ?? "/opt/apba/shared";
            _logger = logger;
        }

        //  All authenticated users can list and download
        [HttpGet]
        [Authorize]
        public IActionResult ListFiles()
        {
            _logger.LogInformation("User {User} listed shared files", User.Identity?.Name);

            var files = Directory.GetFiles(_sharedPath)
                .Select(Path.GetFileName)
                .ToList();

            return Ok(files);
        }

        [HttpGet("{fileName}")]
        [Authorize]
        public IActionResult DownloadFile(string fileName)
        {
            var filePath = Path.Combine(_sharedPath, fileName);
            if (!System.IO.File.Exists(filePath))
                return NotFound();

            _logger.LogInformation("User {User} downloaded file {File}", User.Identity?.Name, fileName);

            var mimeType = "application/octet-stream";
            return PhysicalFile(filePath, mimeType, fileName);
        }

        //  Only Admins can upload new files
        [HttpPost("upload")]
        [Authorize(Roles = nameof(Role.Administrator))]
        public async Task<IActionResult> UploadFile(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest("No file uploaded.");

            var filePath = Path.Combine(_sharedPath, Path.GetFileName(file.FileName));

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            _logger.LogInformation("Admin {User} uploaded file {File}", User.Identity?.Name, file.FileName);

            return Ok(new { message = "File uploaded successfully." });
        }

        //  Only Admins can delete
        [HttpDelete("{fileName}")]
        [Authorize(Roles = nameof(Role.Administrator))]
        public IActionResult DeleteFile(string fileName)
        {
            var filePath = Path.Combine(_sharedPath, fileName);
            if (!System.IO.File.Exists(filePath))
                return NotFound();

            System.IO.File.Delete(filePath);
            _logger.LogWarning("Admin {User} deleted file {File}", User.Identity?.Name, fileName);

            return Ok(new { message = "File deleted successfully." });
        }
    }
