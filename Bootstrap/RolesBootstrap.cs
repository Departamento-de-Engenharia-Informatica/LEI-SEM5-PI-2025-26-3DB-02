using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Authentication;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Bootstrap
{
    /// <summary>
    /// Initializes baseline user-role associations for development or test environments.
    /// </summary>
    /// <remarks>
    /// <para>
    /// This bootstrapper creates one test user per system role defined in the
    /// <see cref="Role"/> enumeration, ensuring that each role has at least one
    /// associated email for quick testing and authorization validation.
    /// </para>
    /// <para>
    /// It is idempotent — running it multiple times will not duplicate entries
    /// in the <c>UserRoles</c> table.
    /// </para>
    /// <para>
    /// Example of inserted users:
    /// <list type="bullet">
    /// <item><description><c>admin@example.com</c> → Administrator</description></item>
    /// <item><description><c>officer@example.com</c> → PortAuthorityOfficer</description></item>
    /// <item><description><c>agent@example.com</c> → ShippingAgentRepresentative</description></item>
    /// <item><description><c>operator@example.com</c> → LogisticsOperator</description></item>
    /// </list>
    /// </para>
    /// </remarks>
    public class RolesBootstrap : IDataBootstrapper
    {
        private readonly APBA_PortManagementDbContext _db;

        /// <summary>
        /// Unique name for this bootstrapper.
        /// </summary>
        public string Name => "v1.4_RolesBootstrap";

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
        /// Executes the role bootstrap routine by seeding one default user for each role.
        /// </summary>
        /// <param name="ct">Optional cancellation token for async operations.</param>
        public async Task BootstrapAsync(CancellationToken ct = default)
        {
            // Default test users for each system role
            var users = new Dictionary<Role, string>
            {
                { Role.Administrator, "admin@example.com" },
                { Role.PortAuthorityOfficer, "officer@example.com" },
                { Role.ShippingAgentRepresentative, "agent@example.com" },
                { Role.LogisticsOperator, "operator@example.com" }
            };

            foreach (var (role, emailStr) in users)
            {
                var email = Email.Create(emailStr);
                await Ensure(email, role.ToString(), ct);
            }

            await _db.SaveChangesAsync(ct);
        }

        /// <summary>
        /// Ensures that a user-role combination exists in the database, inserting it if missing.
        /// </summary>
        /// <param name="email">The user's validated email address.</param>
        /// <param name="roleName">The name of the role (as defined in <see cref="Role"/>).</param>
        /// <param name="ct">Optional cancellation token.</param>
        private async Task Ensure(Email email, string roleName, CancellationToken ct)
        {
            var exists = await _db.UserRoles
                .AnyAsync(x => x.Email == email && x.RoleName == roleName, ct);

            if (!exists)
            {
                _db.UserRoles.Add(new UserRole
                {
                    Id = Guid.NewGuid(),
                    Email = email,
                    RoleName = roleName
                });

                Console.WriteLine($"Added role '{roleName}' for {email.Address}");
            }
        }
    }
}
