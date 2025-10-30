using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Email = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Email;

namespace APBA_PortManagementAPI.Backend.Bootstrap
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
        /// Executes the bootstrap routine to seed default user-role entries.
        /// </summary>
        /// <param name="ct">Optional cancellation token for async operations.</param>
        public async Task BootstrapAsync(CancellationToken ct = default)
        {
            // Default test users for each system role
            var users = new List<(Role Role, string Email, string Username)>
            {
                (Role.Administrator, "admin@example.com", "AdminUser"),
                (Role.PortAuthorityOfficer, "officer@example.com", "PortOfficer"),
                (Role.ShippingAgentRepresentative, "agent@example.com", "AgentRep"),
                (Role.LogisticsOperator, "operator@example.com", "LogOps"),
                (Role.PortAuthorityOfficer, "diogomsgoncalves566@gmail.com", "Diogo Gonçalves"),
                (Role.Administrator, "diogomsgoncalves566@gmail.com", "Diogo Gonçalves"),
                (Role.LogisticsOperator, "diogomsgoncalves566@gmail.com", "Diogo Gonçalves"),
                (Role.ShippingAgentRepresentative, "diogomsgoncalves566@gmail.com", "Diogo Gonçalves")
            };

            foreach (var (role, emailStr, username) in users)
            {
                var email = Email.Create(emailStr);
                await Ensure(email, username, role.ToString(), ct);
            }

            await _db.SaveChangesAsync(ct);
        }

        /// <summary>
        /// Ensures that a specific user-role combination exists in the database.
        /// </summary>
        /// <param name="email">The user's email address (value object).</param>
        /// <param name="username">The user's username.</param>
        /// <param name="roleName">The name of the assigned role.</param>
        /// <param name="ct">Optional cancellation token.</param>
        private async Task Ensure(Email email, string username, string roleName, CancellationToken ct)
        {
            var exists = await _db.UserRoles
                .AnyAsync(x => x.Email == email, ct);

            if (!exists)
            {
                _db.UserRoles.Add(new UserRole
                {
                    Id = Guid.NewGuid(),
                    Email = email,
                    Username = username,
                    RoleName = roleName
                });

                Console.WriteLine($"Added user '{username}' ({email.Address}) with role '{roleName}'.");
            }
        }
    }
}
