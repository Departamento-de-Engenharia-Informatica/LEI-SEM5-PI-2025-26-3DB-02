using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;
using System.IO;
using APBA_PortManagementAPI.Infrastructure.Shared;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace APBA_PortManagementAPI.Infrastructure
{
    public class APBA_PortManagementDbContextFactory : IDesignTimeDbContextFactory<APBA_PortManagementDbContext>
    {
        public APBA_PortManagementDbContext CreateDbContext(string[] args)
        {
            var optionsBuilder = new DbContextOptionsBuilder<APBA_PortManagementDbContext>();

            var configuration = new ConfigurationBuilder()
                .SetBasePath(Directory.GetCurrentDirectory()) // project root
                .AddJsonFile("appsettings.json")
                .AddEnvironmentVariables()
                .Build();

            var connectionString = configuration.GetConnectionString("DefaultConnection");

            optionsBuilder.UseNpgsql(connectionString)
                .ReplaceService<IValueConverterSelector, StronglyEntityIdValueConverterSelector>();

            return new APBA_PortManagementDbContext(optionsBuilder.Options);
        }
    }
}