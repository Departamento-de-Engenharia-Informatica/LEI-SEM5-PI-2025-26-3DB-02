using APBA_PortManagementAPI.Backend.Domain.Authentication.Auth0;
using APBA_PortManagementAPI.Backend.Domain.Authentication.Dtos;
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
        private const int DeactReasonMax = 256;
        private static string Trunc(string s, int max)
            => string.IsNullOrEmpty(s) ? s : (s.Length <= max ? s : s[..max]);

        
        public UserService(APBA_PortManagementDbContext db, IAuth0Provisioner auth0)
        {
            _db = db ?? throw new ArgumentNullException(nameof(db));
            _auth0 = auth0 ?? throw new ArgumentNullException(nameof(auth0));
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

        // --------- Commands ---------

        /// <summary>
        /// Creates a new (inactive) user.
        /// </summary>
        public async Task<(bool ok, string? error, UserSummaryDto? created)> AddAsync(CreateUserDto dto)
        {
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
                var (okA0, errA0) = await _auth0.SignupUserAsync(dto.Email, dto.Username, password);
                if (!okA0)
                {
                    entity.DeactivationReason = Trunc($"Auth0 signup failed: {errA0}", DeactReasonMax);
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
    }
}