using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Authentication;
using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.StorageAreas;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Domain.Vessels;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Infrastructure
{
    /// <summary>EF Core DbContext.</summary>
    public class APBA_PortManagementDbContext : DbContext
    {
        public DbSet<Vessel> Vessels { get; set; } = null!;
        public DbSet<VesselType> VesselTypes { get; set; } = null!;
        public DbSet<ShippingAgentOrg> ShippingAgentOrgs { get; set; } = null!;
        public DbSet<ShippingAgentRep> ShippingAgentReps { get; set; } = null!;
        public DbSet<StorageArea> StorageAreas { get; set; } = null!;
        public DbSet<Dock> Docks { get; set; } = null!;
        public DbSet<VesselVisit> VesselVisits { get; set; } = null!;
        public DbSet<Qualification> Qualifications { get; set; } = null!;
        public DbSet<CargoManifest> CargoManifests { get; set; } = null!;
        public DbSet<Resource> Resources { get; set; } = null!;

        // IMPORTANT: keep the explicit join as a real entity tracked by EF.
        public DbSet<ResourceQualification> ResourceQualifications { get; set; } = null!;

        public DbSet<BootstrapHistory> BootstrapHistory => Set<BootstrapHistory>();
        public DbSet<OperationalStaff> OperationalStaffs { get; set; } = null!;
        public DbSet<UserRole> UserRoles => Set<UserRole>();

        public APBA_PortManagementDbContext(DbContextOptions<APBA_PortManagementDbContext> options)
            : base(options) { }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Pick up every IEntityTypeConfiguration<> (Resource, ResourceQualification, Dock, etc.)
            modelBuilder.ApplyConfigurationsFromAssembly(typeof(APBA_PortManagementDbContext).Assembly);

            // Do NOT add UsingEntity("...") here. The many-to-many is mapped in ResourceEntityTypeConfiguration
            // using the typed join entity ResourceQualification.
        }
    }
}
