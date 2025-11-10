using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Email = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Email;

namespace APBA_PortManagementAPI.Backend.Bootstrap
{
    /// <summary>
    /// Seeds one <see cref="UserRole"/> row per user (unique by Email) with a list of <see cref="Role"/> values.
    /// </summary>
    /// <remarks>
    /// <para>
    /// Idempotent: re-running will upsert the user row, merge roles (distinct), refresh the username,
    /// and enforce the desired active state.
    /// </para>
    /// <para>
    /// Note: <c>IsActive</c> applies to the whole profile (all roles). For negative-path tests,
    /// an inactive profile is included.
    /// </para>
    /// </remarks>
    public class RolesBootstrap : IDataBootstrapper
    {
        private readonly APBA_PortManagementDbContext _db;

        /// <summary>
        /// Unique name for this bootstrapper.
        /// </summary>
        public string Name => "v1.09_RolesBootstrap";

        /// <summary>
        /// The environment profile in which this bootstrapper applies.
        /// </summary>
        public string Profile => "default";

        /// <summary>
        /// Initializes a new instance of the <see cref="RolesBootstrap"/> class.
        /// </summary>
        /// <param name="db">The application's EF Core database context.</param>
        public RolesBootstrap(APBA_PortManagementDbContext db)
        {
            _db = db;
        }

        /// <summary>
        /// Executes the bootstrap routine, inserting or updating per-user role profiles.
        /// </summary>
        public async Task BootstrapAsync(CancellationToken ct = default)
        {
            var users = new List<(string Email, string Username, Role[] Roles, bool IsActive, string? Reason)>
            {
                // Default active users
                ("admin@example.com",    "AdminUser", [Role.Administrator],             true,  null),
                ("officer@example.com",  "PortOfficer", [Role.PortAuthorityOfficer],      true,  null),
                ("agent@example.com",    "AgentRep", [Role.ShippingAgentRepresentative], true,  null),
                ("operator@example.com", "LogOps", [Role.LogisticsOperator],         true,  null),

                // Inactive profile for negative-path tests
                ("inactive_operator@example.com", "InactiveOps",
                    [Role.LogisticsOperator], false, "Inactive by default for testing"),

                // Personal sample: multiple roles on the same profile
                ("diogomsgoncalves566@gmail.com", "Diogo Gonçalves",
                    [
                        Role.PortAuthorityOfficer,
                        Role.Administrator,
                        Role.LogisticsOperator,
                        Role.ShippingAgentRepresentative
                    ],
                    true, null),
                ("1230785@isep.ipp.pt", "Rui Cordeiro",
                    [
                        Role.PortAuthorityOfficer,
                        Role.Administrator,
                        Role.LogisticsOperator,
                        Role.ShippingAgentRepresentative
                    ],
                    true, null),
                ("1231699@isep.ipp.pt", "Daniel Novo",
                    [
                        Role.PortAuthorityOfficer,
                        Role.Administrator,
                        Role.LogisticsOperator,
                        Role.ShippingAgentRepresentative
                    ],
                    true, null),
                ("1231498@isep.ipp.pt", "Paulo Mendes",
                    [
                        Role.PortAuthorityOfficer,
                        Role.Administrator,
                        Role.LogisticsOperator,
                        Role.ShippingAgentRepresentative
                    ],
                    true, null),
                ("1231729@isep.ipp.pt", "Tomás Coutinho",
                    [
                        Role.PortAuthorityOfficer,
                        Role.Administrator,
                        Role.LogisticsOperator,
                        Role.ShippingAgentRepresentative
                    ],
                    true, null)
            };

            foreach (var (emailStr, username, roles, isActive, reason) in users)
            {
                var email = Email.Create(emailStr);
                await EnsureOrMergeUserAsync(email, username, roles, isActive, reason, ct);
            }

            await _db.SaveChangesAsync(ct);
        }

        /// <summary>
        /// Ensures a single user row exists for <paramref name="email"/> and merges roles (distinct).
        /// Also refreshes the username and enforces the desired active state.
        /// </summary>
        private async Task EnsureOrMergeUserAsync(
            Email email,
            string username,
            IEnumerable<Role> roles,
            bool isActive,
            string? reason,
            CancellationToken ct)
        {
            var now = DateTimeOffset.UtcNow;

            var user = await _db.UserRoles
                .FirstOrDefaultAsync(u => u.Email == email, ct);

            if (user is null)
            {
                var entity = new UserRole(
                    Guid.NewGuid(),
                    email,
                    username,
                    roles.Distinct().ToList(),
                    isActive,
                    reason,
                    activatedAtUtc: isActive ? now : null,
                    deactivatedAtUtc: !isActive ? now : null
                );

                _db.UserRoles.Add(entity);
                Console.WriteLine($"[RolesBootstrap] Added '{username}' ({email.Address}) ...");
                return;
            }

            // Refresh username if changed
            if (!string.Equals(user.Username, username, StringComparison.Ordinal))
                user.Username = username;

            // Merge roles (distinct)
            var current = user.Roles.ToHashSet();
            var added = false;
            foreach (var r in roles)
                if (current.Add(r)) added = true;

            if (added)
                user.Roles = current.ToList();

            // Enforce desired active state
            if (user.IsActive != isActive)
            {
                user.IsActive = isActive;
                if (isActive)
                {
                    user.ActivatedAtUtc = now;
                    user.DeactivatedAtUtc = null;
                    user.DeactivationReason = null;
                    Console.WriteLine($"[RolesBootstrap] Activated '{username}' ({email.Address}).");
                }
                else
                {
                    user.ActivatedAtUtc = null;
                    user.DeactivatedAtUtc = now;
                    user.DeactivationReason = reason;
                    Console.WriteLine($"[RolesBootstrap] Deactivated '{username}' ({email.Address}).");
                }
            }
            else
            {
                Console.WriteLine($"[RolesBootstrap] Exists '{username}' ({email.Address}) with roles [{string.Join(", ", user.Roles)}] [{(user.IsActive ? "ACTIVE" : "INACTIVE")}].");
            }
        }
    }
}