using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.AuditLogg;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Documents;
using APBA_PortManagementAPI.Backend.Domain.Logging;
using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using APBA_PortManagementAPI.Backend.Domain.Vessels;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Infrastructure
{
    /// <summary>
    /// Entity Framework Core database context for the APBA Port Management domain.
    /// </summary>
    public class APBA_PortManagementDbContext : DbContext
    {
        /// <summary>Vessel aggregate set.</summary>
        public DbSet<Vessel> Vessels { get; set; } = null!;

        /// <summary>Vessel type catalog.</summary>
        public DbSet<VesselType> VesselTypes { get; set; } = null!;
        
        /// <summary>Shipping Agent organizations (owners/operators).</summary>
        public DbSet<ShippingAgentOrg> ShippingAgentOrgs { get; set; } = null!;

        /// <summary>Shipping Agent representatives (contacts / users).</summary>
        public DbSet<ShippingAgentRep> ShippingAgentReps { get; set; } = null!;

        /// <summary>Storage areas within the port.</summary>
        public DbSet<StorageArea> StorageAreas { get; set; } = null!;

        /// <summary>Dock (berth) aggregates.</summary>
        public DbSet<Dock> Docks { get; set; } = null!;

        /// <summary>Vessel visits (port calls).</summary>
        public DbSet<VesselVisit> VesselVisits { get; set; } = null!;

        /// <summary>Worker/asset qualifications catalog.</summary>
        public DbSet<Qualification> Qualifications { get; set; } = null!;

        /// <summary>Cargo manifests associated with visits and movements.</summary>
        public DbSet<CargoManifest> CargoManifests { get; set; } = null!;

        /// <summary>Operational resources (cranes, tractors, trucks, etc.).</summary>
        public DbSet<Resource> Resources { get; set; } = null!;

        /// <summary> Typed join entity for the many-to-many between Resources and Qualifications.</summary>
        public DbSet<ResourceQualification> ResourceQualifications { get; set; } = null!;
        
        /// <summary>AuditLog.</summary>
        public DbSet<AuditLog> AuditLog { get; set; } = null!;

        /// <summary>Bootstrap execution history for reproducible seeding.</summary>
        public DbSet<BootstrapHistory> BootstrapHistory => Set<BootstrapHistory>();

        /// <summary>Operational staff (humans) registered in the system.</summary>
        public DbSet<OperationalStaff> OperationalStaffs { get; set; } = null!;

        /// <summary>Application user roles resolved from the database.</summary>
        public DbSet<UserRole> UserRoles => Set<UserRole>();
        
        /// <summary>Application activationTokens for the User Activation account.</summary>
        public DbSet<ActivationToken> ActivationTokens => Set<ActivationToken>();

        /// <summary>Application Access Logs.</summary>
        public DbSet<AccessLog> AccessLogs { get; set; } = null!;
        
        /// <summary>Application Rebalance Docks Logs.</summary>
        public DbSet<RebalanceLog> RebalanceLogs { get; set; } = null!;
        
        /// <summary>Application Legal Documents.</summary>
        public DbSet<LegalDocument> LegalDocuments { get; set; } = null!;
        
        /// <summary>
        /// Initializes a new instance of the <see cref="APBA_PortManagementDbContext"/> class.
        /// </summary>
        /// <param name="options">The EF Core context configuration options.</param>
        public APBA_PortManagementDbContext(DbContextOptions<APBA_PortManagementDbContext> options)
            : base(options) { }

        /// <summary>
        /// Applies model configurations for all aggregates and value objects.
        /// </summary>
        /// <param name="modelBuilder">The model builder used to configure EF Core mappings.</param>
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        { 
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(APBA_PortManagementDbContext).Assembly);
            foreach (var entity in modelBuilder.Model.GetEntityTypes())
            {
                foreach (var property in entity.GetProperties())
                {
                    if (property.ClrType == typeof(DateTime) || property.ClrType == typeof(DateTime?))
                    {
                        property.SetValueConverter(
                            new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime, DateTime>(
                                v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(),
                                v => DateTime.SpecifyKind(v, DateTimeKind.Utc)
                            )
                        );
                    }
                }
            }
        }
    }
}
