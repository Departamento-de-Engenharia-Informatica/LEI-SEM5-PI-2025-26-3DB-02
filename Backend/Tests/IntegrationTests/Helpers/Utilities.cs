using System;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.Extensions.DependencyInjection;

namespace APBA_PortManagementAPI.Tests.IntegrationTests.Helpers
{
    /// <summary>
    /// Provides utility methods to initialize, reset, and seed the database during integration tests.
    /// Includes support for running default bootstrappers and manual seeders.
    /// </summary>
    public static class Utilities
    {
        /// <summary>
        /// Ensures that the database exists and runs the registered bootstrappers for the given profile.
        /// </summary>
        /// <param name="services">The service provider used to resolve dependencies.</param>
        /// <param name="profile">The bootstrap profile to use (default: "dev").</param>
        /// <param name="ct">A cancellation token for asynchronous operations.</param>
        private static async Task InitializeDbForTestsAsync(
            IServiceProvider services,
            string profile = "dev",
            CancellationToken ct = default)
        {
            using var scope = services.CreateScope();
            var sp = scope.ServiceProvider;

            var db = sp.GetRequiredService<APBA_PortManagementDbContext>();
            await db.Database.EnsureCreatedAsync(ct);

            var orchestrator = sp.GetRequiredService<BootstrapOrchestrator>();
            await orchestrator.RunAsync(profile, ct);
        }

        /// <summary>
        /// Same as <see cref="InitializeDbForTestsAsync(IServiceProvider,string,CancellationToken)"/>,
        /// but allows one or more manual seeders to run after the bootstrap process.
        /// </summary>
        /// <param name="services">The service provider used to resolve dependencies.</param>
        /// <param name="profile">The bootstrap profile to use (e.g., "dev" or "test").</param>
        /// <param name="ct">A cancellation token for asynchronous operations.</param>
        /// <param name="extraSeeders">One or more additional seeding actions to run after bootstrapping.</param>
        public static async Task InitializeDbForTestsAsync(
            IServiceProvider services,
            string profile,
            CancellationToken ct,
            params Func<APBA_PortManagementDbContext, CancellationToken, Task>[] extraSeeders)
        {
            await InitializeDbForTestsAsync(services, profile, ct);

            // Run additional manual seeders if provided
            if (extraSeeders is { Length: > 0 })
            {
                using var scope = services.CreateScope();
                var sp = scope.ServiceProvider;
                var db = sp.GetRequiredService<APBA_PortManagementDbContext>();

                foreach (var seeder in extraSeeders)
                    await seeder(db, ct);
            }
        }

        /// <summary>
        /// Performs a full database reset (EnsureDeleted + EnsureCreated),
        /// runs all bootstrappers, and executes optional manual seeders.
        /// </summary>
        /// <param name="services">The service provider used to resolve dependencies.</param>
        /// <param name="profile">The bootstrap profile to use (default: "dev").</param>
        /// <param name="ct">A cancellation token for asynchronous operations.</param>
        /// <param name="extraSeeders">One or more additional seeding actions to run after bootstrapping.</param>
        public static async Task ReinitializeDbForTestsAsync(
            IServiceProvider services,
            string profile = "dev",
            CancellationToken ct = default,
            params Func<APBA_PortManagementDbContext, CancellationToken, Task>[] extraSeeders)
        {
            using var scope = services.CreateScope();
            var sp = scope.ServiceProvider;

            var db = sp.GetRequiredService<APBA_PortManagementDbContext>();

            await db.Database.EnsureDeletedAsync(ct);
            await db.Database.EnsureCreatedAsync(ct);

            var orchestrator = sp.GetRequiredService<BootstrapOrchestrator>();
            await orchestrator.RunAsync(profile, ct);

            if (extraSeeders is { Length: > 0 })
            {
                foreach (var seeder in extraSeeders)
                    await seeder(db, ct);
            }
        }

        /// <summary>
        /// Quickly seeds entities into the database (AddRange + SaveChanges).
        /// </summary>
        /// <param name="services">The service provider used to resolve dependencies.</param>
        /// <param name="entities">One or more entities to insert into the database.</param>
        public static async Task SeedEntitiesAsync(
            IServiceProvider services,
            params object[] entities)
        {
            await WithDbAsync(services, async db =>
            {
                await db.AddRangeAsync(entities);
                await db.SaveChangesAsync();
            });
        }

        /// <summary>
        /// Runs a custom seeding function that can contain more complex logic,
        /// such as building aggregates or handling relationships.
        /// </summary>
        /// <param name="services">The service provider used to resolve dependencies.</param>
        /// <param name="seeder">A function that performs the seeding logic.</param>
        public static async Task SeedAsync(
            IServiceProvider services,
            Func<APBA_PortManagementDbContext, Task> seeder)
        {
            await WithDbAsync(services, async db =>
            {
                await seeder(db);
                await db.SaveChangesAsync();
            });
        }
        
        /// <summary>
        /// Generic helper that executes a custom action using a new scoped <see cref="APBA_PortManagementDbContext"/>.
        /// </summary>
        /// <param name="services">The service provider used to resolve dependencies.</param>
        /// <param name="action">The asynchronous action to perform using the database context.</param>
        private static async Task WithDbAsync(
            IServiceProvider services,
            Func<APBA_PortManagementDbContext, Task> action)
        {
            using var scope = services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<APBA_PortManagementDbContext>();
            await action(db);
        }
    }
}