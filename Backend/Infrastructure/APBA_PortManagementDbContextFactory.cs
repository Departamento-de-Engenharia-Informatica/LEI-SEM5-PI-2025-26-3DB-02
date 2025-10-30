using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Npgsql;

namespace APBA_PortManagementAPI.Backend.Infrastructure
{
    /// <summary>
    /// Design-time factory for <see cref="APBA_PortManagementDbContext"/> used by 'dotnet ef'.
    /// 
    /// Provider selection rule:
    ///  - Always probe PostgreSQL first using the administrative database 'postgres'.
    ///  - If the probe succeeds, configure Npgsql with <c>DefaultConnection</c>.
    ///  - If the probe fails, fall back to MySQL using <c>UserContext</c>.
    /// 
    /// This approach avoids false negatives when the target application database
    /// does not exist yet (e.g., before the first migration is applied).
    /// </summary>
    public class APBA_PortManagementDbContextFactory : IDesignTimeDbContextFactory<APBA_PortManagementDbContext>
    {
        /// <summary>
        /// Creates a configured <see cref="APBA_PortManagementDbContext"/> instance for design-time commands.
        /// </summary>
        /// <remarks>
        /// The method reads connection strings from configuration files and environment variables:
        /// - <c>DefaultConnection</c> (PostgreSQL)
        /// - <c>UserContext</c> (MySQL)
        /// </remarks>
        public APBA_PortManagementDbContext CreateDbContext(string[] args)
        {
            var optionsBuilder = new DbContextOptionsBuilder<APBA_PortManagementDbContext>();

            var cfg = new ConfigurationBuilder()
                .SetBasePath(Directory.GetCurrentDirectory())
                .AddJsonFile("appsettings.json", optional: true)
                .AddEnvironmentVariables()
                .Build();

            var pgCs = cfg.GetConnectionString("DefaultConnection");
            var myCs = cfg.GetConnectionString("UserContext");
            var myVer = new MySqlServerVersion(new Version(8, 0, 39));

            if (string.IsNullOrWhiteSpace(pgCs) && string.IsNullOrWhiteSpace(myCs))
            {
                throw new InvalidOperationException(
                    "[EF][DesignTime] Neither 'DefaultConnection' (PostgreSQL) nor 'UserContext' (MySQL) is configured.");
            }

            // ---- Probe PostgreSQL server availability (without requiring the target DB to exist) ----
            var postgresAvailable = false;
            if (!string.IsNullOrWhiteSpace(pgCs))
            {
                try
                {
                    var csb = new NpgsqlConnectionStringBuilder(pgCs)
                    {
                        // Fast timeouts to keep design-time responsive
                        Timeout = 2,
                        CommandTimeout = 2,
                        // Always probe against the administrative database 'postgres'
                        Database = "postgres"
                    };

                    using var probe = new NpgsqlConnection(csb.ConnectionString);
                    Console.WriteLine("[EF][DesignTime] Probing PostgreSQL server (db='postgres')...");
                    probe.Open();
                    probe.Close();

                    postgresAvailable = true;
                    Console.WriteLine("[EF][DesignTime] PostgreSQL probe succeeded.");
                }
                catch (PostgresException ex)
                {
                    Console.WriteLine($"[EF][DesignTime][Warn] PostgreSQL probe failed (PostgresException {ex.SqlState}): {ex.Message}");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[EF][DesignTime][Warn] PostgreSQL probe failed: {ex.GetType().Name}: {ex.Message}");
                }
            }
            else
            {
                Console.WriteLine("[EF][DesignTime][Info] 'DefaultConnection' not configured; skipping PostgreSQL probe.");
            }

            // ---- Configure the chosen provider ----
            if (postgresAvailable)
            {
                Console.WriteLine("[EF][DesignTime] Using PostgreSQL provider (DefaultConnection).");
                optionsBuilder
                    .UseNpgsql(pgCs)
                    .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();
            }
            else
            {
                if (string.IsNullOrWhiteSpace(myCs))
                {
                    throw new InvalidOperationException(
                        "[EF][DesignTime] PostgreSQL not available and 'UserContext' (MySQL) is not configured for fallback.");
                }

                Console.WriteLine("[EF][DesignTime] Falling back to MySQL provider (UserContext).");
                optionsBuilder
                    .UseMySql(myCs, myVer)
                    .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();
            }

            return new APBA_PortManagementDbContext(optionsBuilder.Options);
        }
    }
}