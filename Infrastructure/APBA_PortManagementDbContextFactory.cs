using System;
using System.IO;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;
using Npgsql;
using Pomelo.EntityFrameworkCore.MySql.Infrastructure; // MySqlServerVersion
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace APBA_PortManagementAPI.Infrastructure
{
    /// <summary>
    /// Design-time factory for 'dotnet ef' that mirrors the Startup logic:
    /// EFCore:Provider = Auto (default) | PostgreSql | MySql
    /// </summary>
    public sealed class APBA_PortManagementDbContextFactory : IDesignTimeDbContextFactory<APBA_PortManagementDbContext>
    {
        public APBA_PortManagementDbContext CreateDbContext(string[] args)
        {
            var envName = Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT") ?? "Development";

            var cfg = new ConfigurationBuilder()
                .SetBasePath(Directory.GetCurrentDirectory())
                .AddJsonFile("appsettings.json", optional: true)
                .AddJsonFile($"appsettings.{envName}.json", optional: true)
                .AddEnvironmentVariables()
                .AddCommandLine(args) // allows: --EFCore:Provider=MySql
                .Build();

            var provider = cfg["EFCore:Provider"] ?? "Auto";
            var options = new DbContextOptionsBuilder<APBA_PortManagementDbContext>();

            // Connection strings
            var pgCs = cfg.GetConnectionString("DefaultConnection"); // PostgreSQL
            var myCs = cfg.GetConnectionString("UserContext");       // MySQL
            var mySv = new MySqlServerVersion(new Version(8, 0, 39));

            // Lightweight PostgreSQL probe used in "Auto" mode
            bool CanUsePg()
            {
                if (string.IsNullOrWhiteSpace(pgCs)) return false;
                try { using var c = new NpgsqlConnection(pgCs); c.Open(); c.Close(); return true; }
                catch { return false; }
            }

            if (provider.Equals("PostgreSql", StringComparison.OrdinalIgnoreCase))
            {
                options.UseNpgsql(pgCs)
                       .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();
            }
            else if (provider.Equals("MySql", StringComparison.OrdinalIgnoreCase))
            {
                options.UseMySql(myCs, mySv)
                       .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();
            }
            else // Auto: try PostgreSQL; if it fails, use MySQL
            {
                if (CanUsePg())
                    options.UseNpgsql(pgCs)
                           .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();
                else
                    options.UseMySql(myCs, mySv)
                           .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();
            }

            return new APBA_PortManagementDbContext(options.Options);
        }
    }
}