using APBA_PortManagementAPI.Domain.StorageAreas;
using APBA_PortManagementAPI.Domain.Vessels;
using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Infrastructure
{
    /// <summary>
    /// Represents the Entity Framework Core database context for the APBA Port Management domain.
    /// This context defines and configures the database sets (tables) that map to the main domain entities,
    /// such as <see cref="Vessel"/>, <see cref="VesselType"/>, and <see cref="StorageArea"/>.
    /// <para>
    /// It replaces the legacy <c>DDDSample1Context</c> and serves as the main gateway between
    /// the domain layer and the underlying relational database.
    /// </para>
    /// </summary>
    public class APBA_PortManagementDbContext : DbContext
    {
        /// <summary>
        /// Gets or sets the collection of <see cref="StorageArea"/> entities in the database.
        /// Represents the physical areas in the port where cargo or vessels are stored.
        /// </summary>
        public DbSet<StorageArea> StorageAreas { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="VesselType"/> entities in the database.
        /// Defines the types or categories of vessels (e.g., cargo, tanker, passenger).
        /// </summary>
        public DbSet<VesselType> VesselTypes { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="Vessel"/> entities in the database.
        /// Represents the individual vessels registered in the APBA port management system.
        /// </summary>
        public DbSet<Vessel> Vessels { get; set; } = null!;

        /// <summary>
        /// Initializes a new instance of the <see cref="APBA_PortManagementDbContext"/> class
        /// using the specified <see cref="DbContextOptions{TContext}"/>.
        /// </summary>
        /// <param name="options">The options used to configure the context, including database provider and connection settings.</param>
        public APBA_PortManagementDbContext(DbContextOptions<APBA_PortManagementDbContext> options)
            : base(options)
        {
        }

        /// <summary>
        /// Configures the model that was discovered by convention from the entity types exposed in <see cref="DbSet{TEntity}"/> properties.
        /// This method applies all entity type configurations defined in the current assembly,
        /// ensuring a clean separation between domain model classes and persistence configuration.
        /// </summary>
        /// <param name="modelBuilder">The builder being used to construct the model for the context.</param>
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Apply all entity type configurations found in this assembly
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(APBA_PortManagementDbContext).Assembly);
            
            var storageArea = modelBuilder.Entity<StorageArea>();

            // Primary key
            storageArea.HasKey(sa => sa.Id);

            // Map owned TEU capacities
            storageArea.OwnsOne(sa => sa.MaximumCapacity, cb =>
            {
                cb.Property(c => c.Capacity)
                    .HasColumnName("MaximumCapacity")
                    .IsRequired();
            });

            storageArea.OwnsOne(sa => sa.CurrentOccupancy, cb =>
            {
                cb.Property(c => c.Capacity)
                    .HasColumnName("CurrentOccupancy")
                    .IsRequired();
            });

            // Map owned Location value object
            storageArea.OwnsOne(sa => sa.Location, loc =>
            {
                loc.Property(l => l.TerminalName).HasColumnName("Terminal").IsRequired();
                loc.Property(l => l.BerthCode).HasColumnName("Berth").IsRequired();
            });


            // Optional complementary info
            storageArea.Property(sa => sa.ComplementaryInformation)
                .HasMaxLength(250);

        }
    }
}