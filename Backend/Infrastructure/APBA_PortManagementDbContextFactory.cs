using APBA_PortManagementAPI.Backend.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Npgsql;

namespace APBA_PortManagementAPI.Backend.Infrastructure
{
    /// <summary>
    /// Design-time factory for <see cref="APBA_PortManagementDbContext"/>, used by 'dotnet ef'.
    ///
    /// Provider selection:
    ///  1) Probe Azure PostgreSQL via <c>DefaultConnection</c> (admin db 'postgres').
    ///  2) If the probe fails, fall back to MySQL via <c>UserContext</c>.
    ///
    /// Connection strings are read from <c>appsettings.json</c> and environment variables.
    /// This prevents false negatives when the target DB doesn't exist yet.
    /// </summary>
    public class APBA_PortManagementDbContextFactory : IDesignTimeDbContextFactory<APBA_PortManagementDbContext>
    {
        public APBA_PortManagementDbContext CreateDbContext(string[] args)
        {
            var optionsBuilder = new DbContextOptionsBuilder<APBA_PortManagementDbContext>();

            var cfg = new ConfigurationBuilder()
                .SetBasePath(Directory.GetCurrentDirectory())
                .AddJsonFile("appsettings.json", optional: true)
                .AddEnvironmentVariables()
                .Build();

            var pgCs = cfg.GetConnectionString("DefaultConnection"); // DEI PostgreSQL
            var myCs = cfg.GetConnectionString("UserContext");       // MySQL
            var myVer = new MySqlServerVersion(new Version(8, 0, 39));

            if (string.IsNullOrWhiteSpace(pgCs) && string.IsNullOrWhiteSpace(myCs))
            {
                throw new InvalidOperationException(
                    "[EF][DesignTime] Neither PostgreSQL or MySQL is configured.");
            }

            // ---- Try DEI PostgreSQL first ----
            if (!string.IsNullOrWhiteSpace(pgCs))
            {
                try
                {
                    Console.WriteLine("[EF][DesignTime] Connecting to DEI PostgreSQL ...");
                    var csb = new NpgsqlConnectionStringBuilder(pgCs)
                    {
                        Timeout = 2,
                        CommandTimeout = 2,
                        Database = "postgres"
                    };

                    using var connection = new NpgsqlConnection(csb.ConnectionString);
                    connection.Open();
                    connection.Close();

                    Console.WriteLine("[EF][DesignTime] DEI PostgreSQL connected.");
                    optionsBuilder
                        .UseNpgsql(pgCs)
                        .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();

                    return new APBA_PortManagementDbContext(optionsBuilder.Options);
                }
                catch (PostgresException ex)
                {
                    Console.WriteLine($"[EF][DesignTime][Warn] DEI PostgreSQL connection failed (PostgresException {ex.SqlState}): {ex.Message}");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[EF][DesignTime][Warn] DEI PostgreSQL connection failed: {ex.GetType().Name}: {ex.Message}");
                }
            }
            else
            {
                Console.WriteLine("[EF][DesignTime][Info] 'DefaultConnection' not configured; skipping PostgreSQL connection.");
            }

            // ---- Fallback to MySQL ----
            if (string.IsNullOrWhiteSpace(myCs))
                throw new InvalidOperationException("[EF][DesignTime] DEI PostgreSQL unavailable and MySQL is not configured.");

            Console.WriteLine("[EF][DesignTime] Falling back to MySQL ...");
            optionsBuilder
                .UseMySql(myCs, myVer)
                .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();

            return new APBA_PortManagementDbContext(optionsBuilder.Options);
        }
    }
}