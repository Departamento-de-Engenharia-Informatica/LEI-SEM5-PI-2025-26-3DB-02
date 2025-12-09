using System.Net;
using System.Web;
using APBA_PortManagementAPI.Backend.Domain.Authentication.Auth0;
using APBA_PortManagementAPI.Backend.Domain.Authentication.Dtos;
using APBA_PortManagementAPI.Backend.Domain.Notifications;
using APBA_PortManagementAPI.Backend.Domain.Users.Dtos;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Domain.Authentication
{
    /// <summary>
    /// Application service for <see cref="UserRole"/>: queries, create,
    /// activation/deactivation and role management. Persists through DbContext.
    /// </summary>
    public class UserService
    {
        private readonly APBA_PortManagementDbContext _db;
        private readonly IAuth0Provisioner _auth0;
        private readonly IEmailSender _email;
        private readonly string _frontendActivationUrlBase;

        public UserService(APBA_PortManagementDbContext db, IAuth0Provisioner auth0, IEmailSender email,
            IConfiguration configuration)
        {
            _db = db ?? throw new ArgumentNullException(nameof(db));
            _auth0 = auth0 ?? throw new ArgumentNullException(nameof(auth0));
            _email = email;
            var spaOrigins = configuration.GetSection("Spa:Origins").Get<List<string>>();

            if (spaOrigins == null || spaOrigins.Count == 0)
            {
                _frontendActivationUrlBase = "http://localhost:4200";
            }
            else
            {
                var env = configuration["ASPNETCORE_ENVIRONMENT"];
                var isDevelopment = string.Equals(env, "Development", StringComparison.OrdinalIgnoreCase);

                if (isDevelopment)
                {
                    _frontendActivationUrlBase =
                        spaOrigins.FirstOrDefault(o => o.Contains("localhost")) ?? spaOrigins[0];
                }
                else
                {
                    _frontendActivationUrlBase = spaOrigins.FirstOrDefault(o => o.Contains("vs1029.dei.isep.ipp.pt")) ??
                                                 spaOrigins[0];
                }
            }
            
            _frontendActivationUrlBase = _frontendActivationUrlBase.TrimEnd('/') + "/activate";
        }

        // --------- Queries ---------

        /// <summary>
        /// Lists users optionally filtered by a term (email or username).
        /// </summary>
        public async Task<List<UserSummaryDto>> GetAllAsync()
        {
            var users = await _db.UserRoles.AsNoTracking().ToListAsync();

            return users
                .Select(u => new UserSummaryDto
                {
                    Id = u.Id,
                    Email = u.Email.Address,
                    Username = u.Username,
                    IsActive = u.IsActive,
                    DeactivationReason = u.DeactivationReason,
                    ActivatedAtUtc = u.ActivatedAtUtc,
                    DeactivatedAtUtc = u.DeactivatedAtUtc,
                    Roles = u.Roles.Select(r => r.ToString()).ToList()
                })
                .ToList();
        }


        /// <summary>
        /// Gets a single user by ID.
        /// </summary>
        public async Task<UserSummaryDto?> GetByIdAsync(Guid id)
        {
            var u = await _db.UserRoles
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == id);

            if (u is null) return null;

            return new UserSummaryDto
            {
                Id = u.Id,
                Email = u.Email.Address,
                Username = u.Username,
                IsActive = u.IsActive,
                DeactivationReason = u.DeactivationReason,
                ActivatedAtUtc = u.ActivatedAtUtc,
                DeactivatedAtUtc = u.DeactivatedAtUtc,
                Roles = u.Roles.Select(r => r.ToString()).ToList()
            };
        }
        
        /// <summary>
        /// Retrieves a user's summary information based on their email address.
        /// </summary>
        /// <param name="emailString">The raw email address string to search for.</param>
        /// <returns>
        /// A <see cref="UserSummaryDto"/> containing the user's details (such as ID, username, roles, and activation status) 
        /// if a matching user is found; otherwise, <c>null</c>.
        /// </returns>
        /// <remarks>
        /// This method performs the following operations:
        /// <list type="number">
        ///   <item><description>Converts the input string into an <see cref="Email"/> value object to ensure domain validity.</description></item>
        ///   <item><description>Queries the database using <c>AsNoTracking()</c> for read-only performance optimization.</description></item>
        ///   <item><description>Compares the full Value Object to ensure correct SQL translation by Entity Framework Core.</description></item>
        /// </list>
        /// </remarks>
        public async Task<UserSummaryDto?> GetByEmailAsync(string emailString)
        {
            // 1. Create the Value Object instance to allow EF Core to use the correct Value Converter
            var emailVo = Email.Create(emailString);

            // 2. Query the database comparing the full Email object
            // .AsNoTracking() is used because this is a read-only operation
            var u = await _db.UserRoles
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Email.Equals(emailVo)); 

            if (u is null) return null;

            return new UserSummaryDto
            {
                Id = u.Id,
                Email = u.Email.Address,
                Username = u.Username,
                IsActive = u.IsActive,
                DeactivationReason = u.DeactivationReason,
                ActivatedAtUtc = u.ActivatedAtUtc,
                DeactivatedAtUtc = u.DeactivatedAtUtc,
                Roles = u.Roles.Select(r => r.ToString()).ToList()
            };
        }

        // --------- Commands ---------

        /// <summary>
        /// Creates a new (inactive) user.
        /// </summary>
        public async Task<(bool ok, string? error, UserSummaryDto? created)> AddAsync(CreateUserDto dto)
        {
            var hasEmail = !string.IsNullOrWhiteSpace(dto.Email);
            var hasUser = !string.IsNullOrWhiteSpace(dto.Username);
            switch (hasEmail)
            {
                case false when !hasUser:
                    throw new InvalidOperationException("Email Or Username Required");
                case true:
                {
                    if (dto.Email != null)
                    {
                        var email = Email.Create(dto.Email);
                        var existing = await _db.UserRoles.AsNoTracking()
                            .FirstOrDefaultAsync(u => u.Email == email);
                        if (existing != null)
                            throw new InvalidOperationException($"User with email '{dto.Email}' already exists.");
                    }

                    break;
                }
            }

            var emailVo = string.IsNullOrWhiteSpace(dto.Email) ? null : Email.Create(dto.Email);

            var password = "User123!!!";
            if (!string.IsNullOrWhiteSpace(dto.Email))
            {
                var local = dto.Email.Split('@')[0];
                password = (string.IsNullOrEmpty(local)
                    ? "User"
                    : char.ToUpper(local[0]) + (local.Length > 1 ? local[1..] : "")) + "123!!!";
            }

            var now = DateTimeOffset.UtcNow;
            var roles = ParseRoles(dto.Roles);
            var entity = new UserRole(
                id: Guid.NewGuid(),
                email: emailVo,
                username: string.IsNullOrWhiteSpace(dto.Username) ? null : dto.Username.Trim(),
                roles: roles,
                isActive: false,
                deactivationReason: "Created inactive. Awaiting activation.",
                activatedAtUtc: null,
                deactivatedAtUtc: now
            );
            _db.UserRoles.Add(entity);
            await _db.SaveChangesAsync();

            if (!string.IsNullOrWhiteSpace(dto.Email))
            {
                var (okA0, _) = await _auth0.SignupUserAsync(dto.Email, dto.Username, password);
                if (!okA0)
                {
                    entity.DeactivationReason = "Created inactive. Awaiting activation. - Account created in Auth0";
                    await _db.SaveChangesAsync();
                }
            }

            return (true, null, new UserSummaryDto
            {
                Id = entity.Id,
                Email = entity.Email.Address,
                Username = entity.Username,
                IsActive = entity.IsActive,
                DeactivationReason = entity.DeactivationReason,
                ActivatedAtUtc = entity.ActivatedAtUtc,
                DeactivatedAtUtc = entity.DeactivatedAtUtc,
                Roles = entity.Roles.Select(r => r.ToString()).ToList()
            });
        }

        private static List<Role> ParseRoles(List<string>? inRoles)
        {
            var list = new List<Role>();
            foreach (var r in inRoles ?? Enumerable.Empty<string>())
                if (Enum.TryParse<Role>(r, true, out var role))
                    list.Add(role);
            return list.Distinct().ToList();
        }

        /// <summary>
        /// Generates a single-use activation token and emails the corresponding user with an activation link.
        /// </summary>
        /// <param name="userId">The unique identifier of the user to activate.</param>
        /// <returns>
        /// A tuple indicating whether the operation succeeded:
        /// - <c>ok</c>: <c>true</c> if successful, otherwise <c>false</c>.
        /// - <c>error</c>: A specific error code, if any (e.g. "NotFound", "UserHasNoEmail").
        /// </returns>
        public async Task<(bool ok, string? error)> SendActivationLinkAsync(Guid userId)
        {
            var u = await _db.UserRoles.FirstOrDefaultAsync(x => x.Id == userId);
            if (u is null) return (false, "NotFound");
            if (string.IsNullOrWhiteSpace(u.Email.Address)) return (false, "UserHasNoEmail");

            var (raw, hash) = ActivationToken.NewRawAndHash();
            var entity = new ActivationToken
            {
                UserId = u.Id,
                TokenHash = hash,
                CreatedAtUtc = DateTimeOffset.UtcNow,
                ExpiresAtUtc = DateTimeOffset.UtcNow.AddHours(48),
            };
            _db.ActivationTokens.Add(entity);
            await _db.SaveChangesAsync();

            var url = $"{_frontendActivationUrlBase}?token={HttpUtility.UrlEncode(raw)}";

            var body = $@"<!doctype html>
<html lang=""en"">
<head>
  <meta charset=""utf-8"">
  <meta name=""viewport"" content=""width=device-width, initial-scale=1"">
  <title>Activate your account</title>
  <style>
    /* Some clients ignore <style>, so all critical styles are inline below.
       These are only fallbacks for clients that DO support it. */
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
        <!-- Card -->
        <table role=""presentation"" cellpadding=""0"" cellspacing=""0"" width=""100%"" style=""max-width:600px;background:#ffffff;border-radius:12px;border:1px solid #e5e7eb;box-shadow:0 8px 24px rgba(0,0,0,.06);"">
          <!-- Header / Logo -->
          <tr>
            <td align=""center"" style=""padding:28px 28px 8px 28px;"">
              <div style=""font-size:28px;line-height:1.2"">🔐</div>
              <h1 style=""margin:12px 0 0 0;font-family:Segoe UI,Roboto,Arial,sans-serif;font-size:20px;line-height:1.4;color:#111827;font-weight:700;"">
                Verify & Activate Your Account
              </h1>
              <p style=""margin:8px 0 0 0;font-family:Segoe UI,Roboto,Arial,sans-serif;font-size:14px;color:#6b7280;"">
                APBA Port Management
              </p>
            </td>
          </tr>

          <!-- Body copy -->
          <tr>
            <td style=""padding:20px 28px 0 28px;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#374151;font-size:15px;line-height:1.6;"">
              <p style=""margin:0 0 12px 0;"">Hello{(string.IsNullOrWhiteSpace(u.Username) ? "" : $" {WebUtility.HtmlEncode(u.Username)}")},</p>
              <p style=""margin:0 0 12px 0;"">
                An account has been created for <strong>{WebUtility.HtmlEncode(u.Email.Address)}</strong>.
                To complete your first sign-in and enable access, please verify your email and activate your account.
              </p>
              <p style=""margin:0 0 18px 0;color:#6b7280;"">
                For your security, this link is valid for <strong>48 hours</strong> and can only be used once.
              </p>
            </td>
          </tr>

          <!-- Button -->
          <tr>
            <td align=""center"" style=""padding:4px 28px 20px 28px;"">
              <a href=""{url}"" target=""_blank""
                 style=""display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;
                        font-family:Segoe UI,Roboto,Arial,sans-serif;font-size:15px;font-weight:600;
                        padding:12px 20px;border-radius:10px;border:1px solid #1e40af;"">
                Verify & Activate
              </a>
            </td>
          </tr>

          <!-- Secondary link / fallback -->
          <tr>
            <td style=""padding:0 28px 16px 28px;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#6b7280;font-size:12px;line-height:1.6;"">
              <p style=""margin:0 0 6px 0;"">If the button doesn’t work, copy and paste this link into your browser:</p>
              <p style=""word-break:break-all;margin:0;""><a href=""{url}"" style=""color:#2563eb;text-decoration:underline;"">{WebUtility.HtmlEncode(url)}</a></p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style=""padding:8px 28px 8px 28px;"">
              <hr style=""border:none;border-top:1px solid #e5e7eb;margin:0;"">
            </td>
          </tr>

          <!-- Footer / Help -->
          <tr>
            <td style=""padding:12px 28px 28px 28px;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#6b7280;font-size:12px;line-height:1.6;"">
              <p style=""margin:0 0 8px 0;"">
                If you didn’t request this account, you can safely ignore this email.
              </p>
              <p style=""margin:0;"">
                Need help? Contact support at
                <a href=""mailto:support@apba.pt"" style=""color:#2563eb;text-decoration:underline;"">support@apba.pt</a>.
              </p>
            </td>
          </tr>
        </table>

        <!-- Brand footer -->
        <div style=""max-width:600px;margin:12px auto 0 auto;text-align:center;
                    font-family:Segoe UI,Roboto,Arial,sans-serif;font-size:11px;color:#9ca3af;"">
          © {DateTime.UtcNow:yyyy} APBA Port Management • All rights reserved
        </div>
      </td>
    </tr>
  </table>
</body>
</html>";

            await _email.SendAsync(u.Email.Address, "Activate your account", body);

            return (true, null);
        }

        /// <summary>
        /// Validates an activation token and activates the corresponding user account
        /// in the Identity and Access Management (IAM) system.
        /// </summary>
        /// <param name="rawToken">
        /// The raw (unhashed) activation token received from the frontend.
        /// </param>
        /// <returns>
        /// A tuple containing the result of the operation:
        /// <list type="bullet">
        ///   <item>
        ///     <description><c>ok</c> — <c>true</c> if the activation succeeded; otherwise <c>false</c>.</description>
        ///   </item>
        ///   <item>
        ///     <description><c>error</c> — A specific error code if the activation fails 
        ///     (e.g., <c>"InvalidToken"</c>, <c>"AlreadyUsed"</c>, <c>"Expired"</c>, or <c>"NotFound"</c>).</description>
        ///   </item>
        ///   <item>
        ///     <description><c>user</c> — A <see cref="UserSummaryDto"/> object containing
        ///     user information if activation is successful; otherwise <c>null</c>.</description>
        ///   </item>
        /// </list>
        /// </returns>
        /// <remarks>
        /// This method performs the following steps:
        /// <list type="number">
        ///   <item><description>Validates that the token is not null or empty.</description></item>
        ///   <item><description>Computes the token hash and retrieves the corresponding record from the database.</description></item>
        ///   <item><description>Ensures that the token exists, is not expired, and has not been used before.</description></item>
        ///   <item><description>Activates the user account by setting <c>IsActive = true</c> and clearing deactivation fields.</description></item>
        ///   <item><description>Marks the token as used and saves all changes to the database.</description></item>
        /// </list>
        /// </remarks>
        public async Task<(bool ok, string? error, UserSummaryDto? user)> ActivateWithTokenAsync(string rawToken)
        {
            if (string.IsNullOrWhiteSpace(rawToken)) return (false, "InvalidToken", null);

            var tokenHash = ActivationToken.Hash(rawToken);
            var tok = await _db.ActivationTokens.FirstOrDefaultAsync(t => t.TokenHash == tokenHash);
            if (tok is null) return (false, "InvalidToken", null);
            if (tok.IsUsed()) return (false, "AlreadyUsed", null);
            if (tok.IsExpired()) return (false, "Expired", null);

            var u = await _db.UserRoles.FirstOrDefaultAsync(x => x.Id == tok.UserId);
            if (u is null) return (false, "NotFound", null);

            u.IsActive = true;
            u.DeactivationReason = null;
            u.ActivatedAtUtc = DateTimeOffset.UtcNow;
            u.DeactivatedAtUtc = null;

            tok.MarkUsedNow();
            await _db.SaveChangesAsync();

            return (true, null, new UserSummaryDto
            {
                Id = u.Id,
                Email = u.Email.Address,
                Username = u.Username,
                IsActive = u.IsActive,
                DeactivationReason = u.DeactivationReason,
                ActivatedAtUtc = u.ActivatedAtUtc,
                DeactivatedAtUtc = u.DeactivatedAtUtc,
                Roles = u.Roles.Select(r => r.ToString()).ToList()
            });
        }

        /// <summary>
        /// Deactivates a user with an optional reason.
        /// </summary>
        public async Task<(bool ok, string? error, UserSummaryDto? user)> DeactivateAsync(Guid id, string? reason)
        {
            var u = await _db.UserRoles.FirstOrDefaultAsync(x => x.Id == id);
            if (u is null) return (false, "NotFound", null);

            u.IsActive = false;
            u.DeactivationReason = string.IsNullOrWhiteSpace(reason) ? "Deactivated by admin." : reason.Trim();
            u.DeactivatedAtUtc = DateTimeOffset.UtcNow;
            u.ActivatedAtUtc = null;

            await _db.SaveChangesAsync();

            return (true, null, new UserSummaryDto
            {
                Id = u.Id,
                Email = u.Email.Address,
                Username = u.Username,
                IsActive = u.IsActive,
                DeactivationReason = u.DeactivationReason,
                ActivatedAtUtc = u.ActivatedAtUtc,
                DeactivatedAtUtc = u.DeactivatedAtUtc,
                Roles = u.Roles.Select(r => r.ToString()).ToList()
            });
        }

        /// <summary>
        /// Activates a user.
        /// </summary>
        public async Task<(bool ok, string? error, UserSummaryDto? user)> ActivateAsync(Guid id)
        {
            var u = await _db.UserRoles.FirstOrDefaultAsync(x => x.Id == id);
            if (u is null) return (false, "NotFound", null);

            u.IsActive = true;
            u.DeactivationReason = null;
            u.ActivatedAtUtc = DateTimeOffset.UtcNow;
            u.DeactivatedAtUtc = null;

            await _db.SaveChangesAsync();

            return (true, null, new UserSummaryDto
            {
                Id = u.Id,
                Email = u.Email.Address,
                Username = u.Username,
                IsActive = u.IsActive,
                DeactivationReason = u.DeactivationReason,
                ActivatedAtUtc = u.ActivatedAtUtc,
                DeactivatedAtUtc = u.DeactivatedAtUtc,
                Roles = u.Roles.Select(r => r.ToString()).ToList()
            });
        }

        /// <summary>
        /// Replaces all roles of a user.
        /// </summary>
        public async Task<(bool ok, string? error, UserSummaryDto? user)> ReplaceRolesAsync(Guid id,
            List<string>? rolesIn)
        {
            var u = await _db.UserRoles.FirstOrDefaultAsync(x => x.Id == id);
            if (u is null) return (false, "NotFound", null);

            var newRoles = new List<Role>();
            foreach (var r in rolesIn ?? Enumerable.Empty<string>())
            {
                if (!Enum.TryParse<Role>(r, true, out var role))
                    return (false, $"Invalid role '{r}'.", null);
                newRoles.Add(role);
            }

            u.Roles.Clear();
            u.Roles.AddRange(newRoles.Distinct());
            await _db.SaveChangesAsync();

            return (true, null, new UserSummaryDto
            {
                Id = u.Id,
                Email = u.Email.Address,
                Username = u.Username,
                IsActive = u.IsActive,
                DeactivationReason = u.DeactivationReason,
                ActivatedAtUtc = u.ActivatedAtUtc,
                DeactivatedAtUtc = u.DeactivatedAtUtc,
                Roles = u.Roles.Select(r => r.ToString()).ToList()
            });
        }

        /// <summary>
        /// Adds a single role to a user.
        /// </summary>
        public async Task<(bool ok, string? error, UserSummaryDto? user)> AddRoleAsync(Guid id, string roleStr)
        {
            var u = await _db.UserRoles.FirstOrDefaultAsync(x => x.Id == id);
            if (u is null) return (false, "NotFound", null);

            if (!Enum.TryParse<Role>(roleStr, true, out var role))
                return (false, $"Invalid role '{roleStr}'.", null);

            if (!u.Roles.Contains(role))
                u.Roles.Add(role);

            await _db.SaveChangesAsync();

            return (true, null, new UserSummaryDto
            {
                Id = u.Id,
                Email = u.Email.Address,
                Username = u.Username,
                IsActive = u.IsActive,
                DeactivationReason = u.DeactivationReason,
                ActivatedAtUtc = u.ActivatedAtUtc,
                DeactivatedAtUtc = u.DeactivatedAtUtc,
                Roles = u.Roles.Select(r => r.ToString()).ToList()
            });
        }

        /// <summary>
        /// Removes a single role from a user.
        /// </summary>
        public async Task<(bool ok, string? error, UserSummaryDto? user)> RemoveRoleAsync(Guid id, string roleStr)
        {
            var u = await _db.UserRoles.FirstOrDefaultAsync(x => x.Id == id);
            if (u is null) return (false, "NotFound", null);

            if (!Enum.TryParse<Role>(roleStr, true, out var parsed))
                return (false, $"Invalid role '{roleStr}'.", null);

            u.Roles.RemoveAll(r => r == parsed);
            await _db.SaveChangesAsync();

            return (true, null, new UserSummaryDto
            {
                Id = u.Id,
                Email = u.Email.Address,
                Username = u.Username,
                IsActive = u.IsActive,
                DeactivationReason = u.DeactivationReason,
                ActivatedAtUtc = u.ActivatedAtUtc,
                DeactivatedAtUtc = u.DeactivatedAtUtc,
                Roles = u.Roles.Select(r => r.ToString()).ToList()
            });
        }
        
        /// <summary>
        /// Processes a GDPR rectification request. 
        /// Sends a beautifully formatted email to support.
        /// </summary>
        public async Task RequestRectificationAsync(GdprDto dto)
        {
            var user = await _db.UserRoles
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == dto.UserId);

            if (user == null) throw new KeyNotFoundException("User not found.");
            var safeId = user.Id.ToString();
            var userEmail = user.Email.Address;
            var safeUsername = WebUtility.HtmlEncode(user.Username);

            string FormatLine(string label, GdprFieldRequest req)
            {
                if (req.RequestDeletion)
                {
                    return
                        $"<li style='margin-bottom: 8px;'><strong>{label}:</strong> <span style='color: #dc2626; font-weight: bold;'>[REQUEST TO DELETE]</span></li>";
                }

                if (!string.IsNullOrWhiteSpace(req.NewValue))
                {
                    return
                        $"<li style='margin-bottom: 8px;'><strong>{label}:</strong> Change to: <em>{WebUtility.HtmlEncode(req.NewValue)}</em></li>";
                }

                return "";
            }

            var changesSb = new System.Text.StringBuilder();
            changesSb.Append("<ul style='padding-left: 20px; color: #374151;'>");
            if (dto.OfficialName != null) changesSb.Append(FormatLine("Official Name", dto.OfficialName));
            if (dto.Phone != null) changesSb.Append(FormatLine("Phone Number", dto.Phone));
            if (dto.Email != null) changesSb.Append(FormatLine("Contact Email", dto.Email));
            if (dto.CitizenId != null) changesSb.Append(FormatLine("Citizen ID", dto.CitizenId));
            if (dto.Nationality != null) changesSb.Append(FormatLine("Nationality", dto.Nationality));

            changesSb.Append("</ul>");

            var year = DateTime.UtcNow.Year;
            var body = $@"<!doctype html>
<html lang=""en"">
<head>
  <meta charset=""utf-8"">
  <title>GDPR Rectification Request</title>
</head>
<body style=""margin:0;padding:0;background:#f3f4f6;font-family:Segoe UI,Roboto,Arial,sans-serif;"">
  <table role=""presentation"" width=""100%"" style=""background:#f3f4f6;padding:24px 0;"">
    <tr>
      <td align=""center"">
        <table role=""presentation"" width=""100%"" style=""max-width:600px;background:#ffffff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.06);"">
          
          <tr>
            <td align=""center"" style=""padding:30px 30px 10px 30px;"">
              <div style=""font-size:32px;margin-bottom:10px;"">🛡️</div>
              <h1 style=""margin:0;font-size:20px;color:#111827;font-weight:700;"">GDPR Data Rectification</h1>
              <p style=""margin:5px 0 0 0;font-size:14px;color:#6b7280;"">APBA Port Management • Legal Dept.</p>
            </td>
          </tr>

          <tr>
            <td style=""padding:20px 30px;"">
              <div style=""background-color:#eff6ff; border:1px solid #bfdbfe; border-left:4px solid #2563eb; border-radius:6px; padding:15px;"">
                <p style=""margin:0 0 8px 0; color:#1e40af; font-size:14px; font-weight:bold; text-transform:uppercase;"">User Information</p>
                <p style=""margin:0 0 4px 0; color:#1e3a8a; font-size:16px;""><strong>Username:</strong> {safeUsername}</p>
                <p style=""margin:0 0 4px 0; color:#374151; font-size:13px; font-family:monospace;""><strong>ID:</strong> {safeId}</p>
                <p style=""margin:0; color:#374151; font-size:14px;""><strong>Email:</strong> <a href=""mailto:{userEmail}"" style=""color:#2563eb;text-decoration:none;"">{userEmail}</a></p>
              </div>
            </td>
          </tr>

          <tr>
            <td style=""padding:0 30px 10px 30px;color:#374151;font-size:15px;line-height:1.6;"">
              <p>Hello Support,</p>
              <p>The user identified above has requested corrections to their personal data pursuant to <strong>Article 16 of the GDPR</strong> (Right to Rectification).</p>
              <p>Please review and update the following records in the database:</p>
            </td>
          </tr>

          <tr>
            <td style=""padding:0 30px;"">
               {changesSb}
            </td>
          </tr>

          <tr>
            <td align=""center"" style=""padding:30px;"">
              <a href=""mailto:{userEmail}?subject=Re: GDPR Rectification Request"" 
                 style=""display:inline-block;padding:12px 24px;background-color:#2563eb;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;font-size:15px;"">
                ↩️ Reply to User
              </a>
            </td>
          </tr>

          <tr>
            <td style=""background-color:#f9fafb;padding:20px;text-align:center;font-size:12px;color:#9ca3af;border-top:1px solid #e5e7eb;"">
              <p style=""margin:0;"">This is an automated legal compliance message.</p>
              <p style=""margin:5px 0 0 0;"">© {year} APBA Port Management.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>";
            await _email.SendAsync("smartportapba@gmail.com", $"Action Required: Data Change Request - {user.Username}", body);
        }
        
        /// <summary>
        /// Processes a GDPR "Right to be Forgotten" request.
        /// Sends a high-priority email to support requesting account deletion.
        /// </summary>
        /// <param name="userId">The ID of the user requesting deletion.</param>
        public async Task RequestAccountDeletionAsync(Guid userId)
        {
            var user = await _db.UserRoles
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user == null)
                throw new KeyNotFoundException("User not found.");

            var userEmail = user.Email.Address;
            var safeUsername = WebUtility.HtmlEncode(user.Username);
            var safeId = user.Id.ToString();
            var year = DateTime.UtcNow.Year;
            
            var body = $@"<!doctype html>
<html lang=""en"">
<head>
  <meta charset=""utf-8"">
  <title>GDPR Deletion Request</title>
</head>
<body style=""margin:0;padding:0;background:#fef2f2;font-family:Segoe UI,Roboto,Arial,sans-serif;"">
  <table role=""presentation"" width=""100%"" style=""background:#fef2f2;padding:24px 0;"">
    <tr>
      <td align=""center"">
        <table role=""presentation"" width=""100%"" style=""max-width:600px;background:#ffffff;border-radius:12px;border:1px solid #fee2e2;overflow:hidden;box-shadow:0 8px 24px rgba(220, 38, 38, 0.08);"">
          
          <tr>
            <td align=""center"" style=""padding:30px 30px 10px 30px;"">
              <div style=""font-size:32px;margin-bottom:10px;"">🚫</div>
              <h1 style=""margin:0;font-size:22px;color:#991b1b;font-weight:700;"">Account Deletion Request</h1>
              <p style=""margin:5px 0 0 0;font-size:14px;color:#b91c1c;"">Right to be Forgotten (GDPR Art. 17)</p>
            </td>
          </tr>

          <tr>
            <td style=""padding:20px 30px;"">
              <div style=""background-color:#fff1f2; border:1px solid #fecdd3; border-left:4px solid #e11d48; border-radius:6px; padding:15px;"">
                <p style=""margin:0 0 8px 0; color:#9f1239; font-size:14px; font-weight:bold; text-transform:uppercase;"">Target Account</p>
                <p style=""margin:0 0 4px 0; color:#881337; font-size:16px;""><strong>Username:</strong> {safeUsername}</p>
                <p style=""margin:0 0 4px 0; color:#374151; font-size:13px; font-family:monospace;""><strong>ID:</strong> {safeId}</p>
                <p style=""margin:0; color:#374151; font-size:14px;""><strong>Email:</strong> <a href=""mailto:{userEmail}"" style=""color:#e11d48;text-decoration:none;"">{userEmail}</a></p>
              </div>
            </td>
          </tr>

          <tr>
            <td style=""padding:0 30px 20px 30px;color:#374151;font-size:15px;line-height:1.6;"">
              <p>Hello Support,</p>
              <p>The user identified above has formally requested the <strong>permanent deletion</strong> of their account and all associated personal data.</p>
              <p style=""background: #fff; border: 1px dashed #ef4444; padding: 10px; color: #b91c1c;"">
                 <strong>Action Required:</strong> Verify if there are legal grounds to retain data (e.g., pending transactions). If not, proceed with the erasure within 30 days.
              </p>
            </td>
          </tr>

          <tr>
            <td align=""center"" style=""padding:20px 30px 40px 30px;"">
              <a href=""mailto:{userEmail}?subject=Confirmation: Account Deletion Process Started"" 
                 style=""display:inline-block;padding:12px 24px;background-color:#dc2626;color:#ffffff;text-decoration:none;border-radius:6px;font-weight:bold;font-size:15px;"">
                🗑️ Acknowledge Request
              </a>
            </td>
          </tr>

          <tr>
            <td style=""background-color:#f9fafb;padding:20px;text-align:center;font-size:12px;color:#9ca3af;border-top:1px solid #e5e7eb;"">
              <p style=""margin:0;"">This is an automated legal compliance message.</p>
              <p style=""margin:5px 0 0 0;"">© {year} APBA Port Management.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>";

            await _email.SendAsync("smartportapba@gmail.com", $"URGENT: Deletion Request - {user.Username}", body);
        }
    }
}