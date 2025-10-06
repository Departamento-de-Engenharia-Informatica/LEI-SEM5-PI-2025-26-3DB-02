using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Domain.Entities;
using APBA_PortManagementAPI.Domain.Vessels;

namespace APBA_PortManagementAPI.Infrastructure
{
    /// <summary>
    /// EF Core DbContext for the APBA domain.
    /// Replace the old DDDSample1 context with this one.
    /// </summary>
    public class APBA_PortManagementDbContext : DbContext
    {
        // --- DbSets (add more as you implement aggregates) ---
        public DbSet<StorageArea> StorageAreas { get; set; } = null!;
        public DbSet<VesselType>  VesselTypes  { get; set; } = null!;

        public APBA_PortManagementDbContext(DbContextOptions<APBA_PortManagementDbContext> options)
            : base(options) { }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Apply configurations in a single place (if you create separate classes)
            // modelBuilder.ApplyConfigurationsFromAssembly(typeof(APBA_PortManagementDbContext).Assembly);
        }
    }
}
