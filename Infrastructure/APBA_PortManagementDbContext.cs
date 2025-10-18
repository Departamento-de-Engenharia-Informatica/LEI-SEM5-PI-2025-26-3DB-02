using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Authentication;
using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.StorageAreas;
using APBA_PortManagementAPI.Domain.Vessels;
using Microsoft.EntityFrameworkCore;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ShippingAgent;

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
        /// Gets or sets the collection of <see cref="Vessel"/> entities in the database.
        /// Represents the individual vessels registered in the APBA port management system.
        /// </summary>
        public DbSet<Vessel> Vessels { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="VesselType"/> entities in the database.
        /// Defines the types or categories of vessels (e.g., cargo, tanker, passenger).
        /// </summary>
        public DbSet<VesselType> VesselTypes { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="ShippingAgentOrgs"/> entities in the database.
        /// Defines the Shipping Agent Organizations that exist in the system.
        /// </summary>
        public DbSet<ShippingAgentOrg> ShippingAgentOrgs { get; set; } = null;
        
        /// <summary>
        /// Gets or sets the collection of <see cref="ShippingAgentReps"/> entities in the database.
        /// Defines the Shipping Agent Representatives that exist in the system.
        /// </summary>
        public DbSet<ShippingAgentRep> ShippingAgentReps { get; set; } = null;

        /// <summary>
        /// Gets or sets the collection of <see cref="StorageArea"/> entities in the database.
        /// Represents the physical areas in the port where cargo or vessels are stored.
        /// </summary>
        public DbSet<StorageArea> StorageAreas { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="Dock"/> entities in the database.
        /// Represents the docking locations within the port where vessels can be moored.
        /// </summary>
        public DbSet<Dock> Docks { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="VesselVisit"/> entities in the database.
        /// Represents the visits of vessels to the port, including arrival and departure information.
        /// </summary>
        public DbSet<VesselVisit> VesselVisits { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="Qualification"/> entities in the database.
        /// Represents the qualifications required for the physical resources which the staff has to have.
        /// </summary>
        public DbSet<Qualification> Qualifications { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="CargoManifest"/> entities in the database.
        /// Represents the cargo manifests associated with vessel visits, detailing the cargo being transported.
        /// </summary>
        public DbSet<CargoManifest> CargoManifests { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="Resource"/> entities in the database.
        /// Represents the physical resources available at the port, such as cranes, trucks, or forklifts.
        /// </summary>
        public DbSet<Resource> Resources { get; set; } = null!;

        /// <summary>
        /// Tracks which bootstrap routines have already run (by name and profile),
        /// so each bootstrapper executes at most once per profile.
        /// </summary>
        public DbSet<BootstrapHistory> BootstrapHistory => Set<BootstrapHistory>();

        /// <summary>
        /// Gets or sets the collection of <see cref="OperationalStaff"/> entities in the database.
        /// Represents the operational staffs.
        /// </summary>
        public DbSet<OperationalStaff> OperationalStaffs { get; set; } = null!;

        /// <summary>
        /// Gets or sets the collection of <see cref="UserRoles"/> entities in the database.
        /// Represents the operational staffs.
        /// </summary>
        public DbSet<UserRole> UserRoles => Set<UserRole>();
        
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
        }
    }
}