using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace APBA_PortManagementAPI.Tests.IntegrationTests
{
    /// <summary>
    /// Custom <see cref="WebApplicationFactory{TProgram}"/> implementation used for integration testing.
    /// Configures the application to use an in-memory SQLite database and a "Development" environment,
    /// ensuring full isolation and reproducibility between test runs.
    /// </summary>
    /// <typeparam name="TProgram">
    /// The entry point of the API application (typically the <c>Program</c> class).
    /// </typeparam>
    public sealed class IntegrationTestsWebApplicationFactory<TProgram>
        : WebApplicationFactory<TProgram> where TProgram : class
    {
        /// <summary>
        /// Initializes a new instance of the <see cref="IntegrationTestsWebApplicationFactory{TProgram}"/> class.
        /// </summary>
        public IntegrationTestsWebApplicationFactory() { }

        /// <summary>
        /// Configures the test web host environment and dependency injection container.
        /// Sets the database provider to SQLite (in-memory) and injects a shared open connection.
        /// </summary>
        /// <param name="builder">The web host builder used to configure the test environment.</param>
        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            // Define in-memory configuration values for testing
            var testConfig = new Dictionary<string, string?>
            {
                ["EFCore:Provider"] = "Sqlite",           // Tells Startup to use SQLite
                ["ConnectionStrings:UserContext"] = ""    // Not used in tests
            };

            // Use the Development environment and apply test configuration
            builder
                .UseEnvironment("Development")
                .ConfigureAppConfiguration((_, cfg) => cfg.AddInMemoryCollection(testConfig));

            builder.ConfigureServices(services =>
            {
                // Ensure a single open SQLite connection (DataSource=:memory:)
                var existing = services.SingleOrDefault(d => d.ServiceType == typeof(DbConnection));
                if (existing is not null) services.Remove(existing);

                services.AddSingleton<DbConnection>(_ =>
                {
                    var conn = new SqliteConnection("DataSource=:memory:");
                    conn.Open();
                    return conn;
                });

                // IMPORTANT: Do not call AddDbContext
                // Startup will automatically register APBA_PortManagementDbContext
                // with UseSqlite(connection) due to EFCore:Provider = "Sqlite".
            });
        }
    }
}
