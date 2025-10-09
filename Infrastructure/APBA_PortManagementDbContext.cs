using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.StorageAreas;
using APBA_PortManagementAPI.Domain.Vessels;
using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure.Vessels;
using APBA_PortManagementAPI.Infrastructure.VesselTypes;

namespace APBA_PortManagementAPI.Infrastructure
{
    /// <summary>
    /// EF Core DbContext for the APBA domain.
    /// Replace the old DDDSample1 context with this one.
    /// </summary>
    public class APBA_PortManagementDbContext : DbContext
    {
        // --- DbSets ---
        public DbSet<StorageArea> StorageAreas { get; set; } = null!;
        public DbSet<VesselType>  VesselTypes  { get; set; } = null!;
        public DbSet<Vessel>  Vessels  { get; set; } = null!;

        public APBA_PortManagementDbContext(DbContextOptions<APBA_PortManagementDbContext> options)
            : base(options) { }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Apply configurations in a single place (if you create separate classes)
            // modelBuilder.ApplyConfigurationsFromAssembly(typeof(APBA_PortManagementDbContext).Assembly);
            modelBuilder.ApplyConfiguration(new VesselEntityTypeConfiguration());
            modelBuilder.ApplyConfiguration(new VesselTypeEntityTypeConfiguration());
            
            // --- StorageArea configuration ---
            // StorageArea configuration
            modelBuilder.Entity<StorageArea>(builder =>
            {
                builder.HasKey(sa => sa.Id);

                // Map strongly-typed ID to string
                builder.Property(sa => sa.Id)
                    .HasConversion(
                        id => id.AsString(),          // StorageArea -> string
                        s => new StringId<StorageArea>(s) // string -> StorageArea
                    )
                    .HasMaxLength(100)
                    .IsRequired();

                builder.Property(sa => sa.Type)
                    .IsRequired();

                // Map MaximumCapacity and CurrentOccupancy as owned value objects
                builder.OwnsOne(sa => sa.MaximumCapacity, mc =>
                {
                    mc.Property(c => c.Capacity).HasColumnName("MaximumCapacity").IsRequired();
                });

                builder.OwnsOne(sa => sa.CurrentOccupancy, co =>
                {
                    co.Property(c => c.Capacity).HasColumnName("CurrentOccupancy").IsRequired();
                });

                // Map Location as an owned value object
                builder.OwnsOne(sa => sa.Location);

                builder.Property(sa => sa.ComplementaryInformation)
                    .HasMaxLength(500);
            });
        }
    }
}
