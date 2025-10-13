using APBA_PortManagementAPI.Domain.CargoManifests.Containers;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Infrastructure.VesselVisits
{
    internal class VesselVisitEntityTypeConfiguration : IEntityTypeConfiguration<VesselVisit>
    {
        public void Configure(EntityTypeBuilder<VesselVisit> builder)
        {
            // ---------------- Primary Key ----------------
            builder.HasKey(v => v.Id);

            builder.Property(v => v.Id)
                   .HasConversion(
                       id => id.AsString(),
                       s => new StringId<VesselVisit>(s))
                   .ValueGeneratedNever();

            // ---------------- Scalar properties ----------------
            builder.Property(v => v.ETA)
                   .HasColumnName("EtaUtc")
                   .IsRequired();

            builder.Property(v => v.ETD)
                   .HasColumnName("EtdUtc")
                   .IsRequired();

            builder.Property(v => v.Status)
                   .HasConversion<string>()
                   .IsRequired();
            
            builder.Property(v => v.Justification)
                   .HasMaxLength(500)
                   .IsRequired(false);

            builder.Property(v => v.AssignedDock)
                   .HasConversion(
                       id => id == null ? null : id.AsString(),
                       s => s == null ? null : new StringId<Dock>(s))
                   .HasColumnName("AssignedDockId")
                   .IsRequired(false);

            // ---------------- Table mapping ----------------
            builder.ToTable("VesselVisits");

            // ---------------- Cargo manifests ----------------
            builder.HasMany(v => v.CargoManifests)
                   .WithOne()
                   .HasForeignKey("VesselVisitId")
                   .IsRequired();

            // ---------------- CrewInformation value object ----------------
            builder.OwnsOne(v => v.CrewInformation, ci =>
            {
                // Scalar properties
                ci.Property(c => c.CaptainName)
                  .HasMaxLength(200)
                  .IsRequired();

                ci.Property(c => c.CrewMembersNumber);

                // ---------------- CrewMembers collection inside CrewInformation ----------------
                ci.OwnsMany(c => c.CrewMembers, cm =>
                {
                    cm.WithOwner().HasForeignKey("VesselVisitId");
                    cm.HasKey(c => c.Id);

                    // Map Name as owned type
                    cm.OwnsOne(c => c.Name, n =>
                    {
                        n.Property(x => x.FirstName)
                            .HasColumnName("FirstName")
                            .HasMaxLength(100)
                            .IsRequired();

                        n.Property(x => x.LastName)
                            .HasColumnName("LastName")
                            .HasMaxLength(100)
                            .IsRequired();
                    });

                    cm.Property(c => c.Nationality)
                      .HasMaxLength(100)
                      .IsRequired();

                    cm.ToTable("CrewMembers");
                });

                // Ignore SecurityOfficers if not mapped
                ci.Ignore(c => c.SecurityOfficers);
            });
        }
    }
}
