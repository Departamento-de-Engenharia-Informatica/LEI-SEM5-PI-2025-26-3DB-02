using System.Security.Claims;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

[ApiController]
[Route("me")]
public class MeController : ControllerBase
{
    [HttpGet]
    [Authorize]
    public IActionResult Me()
    {
        var claims = User.Claims.Select(c => new { c.Type, c.Value });
        return Ok(new {
            name  = User.Identity?.Name,
            sub   = User.FindFirst("sub")?.Value,
            email = User.FindFirst(ClaimTypes.Email)?.Value ?? User.FindFirst("email")?.Value,
            claims
        });
    }

    [HttpGet("role")]
    [Authorize]
    public async Task<IActionResult> MyRole([FromServices] APBA_PortManagementDbContext db)
    {
        var email = User.FindFirst(ClaimTypes.Email)?.Value ?? User.FindFirst("email")?.Value;
        var username = User.FindFirst("preferred_username")?.Value
                       ?? (!string.IsNullOrWhiteSpace(User.Identity?.Name) && !(User.Identity?.Name?.Contains('@') ?? false)
                           ? User.Identity?.Name
                           : null);

        IQueryable<string> q;
        if (!string.IsNullOrWhiteSpace(email))
            q = db.UserRoles.Where(x => x.Email == Email.Create(email)).Select(x => x.RoleName);
        else if (!string.IsNullOrWhiteSpace(username))
            q = db.UserRoles.Where(x => x.Username == username).Select(x => x.RoleName);
        else
            return Forbid();

        var roles = await q.Distinct().ToListAsync();
        return roles.Count == 0 ? StatusCode(StatusCodes.Status403Forbidden, new { message = "No active role assigned." }) : Ok(new { roles });
    }
}