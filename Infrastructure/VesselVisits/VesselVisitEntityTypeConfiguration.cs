using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.Docks;

namespace APBA_PortManagementAPI.Infrastructure.VesselVisits
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="VesselVisit"/> aggregate.
    /// Defines keys, conversions, owned value objects, collections, and table mappings.
    /// </summary>
    internal class VesselVisitEntityTypeConfiguration : IEntityTypeConfiguration<VesselVisit>
    {
        /// <summary>
        /// Configures the <see cref="VesselVisit"/> entity, including primary key,
        /// scalar properties, owned types, and relationships.
        /// </summary>
        /// <param name="builder">
        /// The <see cref="EntityTypeBuilder{TEntity}"/> used to configure the entity.
        /// </param>
        public void Configure(EntityTypeBuilder<VesselVisit> builder)
        {
            // ---------------- Primary Key ----------------
            builder.HasKey(v => v.Id);

            builder.Property(v => v.Id)
                   .HasConversion(
                       id => id.AsString(),
                       s => new StringId<VesselVisit>(s))
                   .ValueGeneratedNever();

            // ---------------- Scalar Properties ----------------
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

            // Assigned dock stored as nullable FK string (strong-typed in domain)
            builder.Property(v => v.AssignedDock)
                   .HasConversion(
                       id => id == null ? null : id.AsString(),
                       s => s == null ? null : new StringId<Dock>(s))
                   .HasColumnName("AssignedDockId")
                   .IsRequired(false);

            // ---------------- Table Mapping ----------------
            builder.ToTable("VesselVisits");

            // ---------------- Relationship: Cargo Manifests ----------------
            builder.HasMany(v => v.CargoManifests)
                   .WithOne()
                   .HasForeignKey("VesselVisitId")
                   .IsRequired();

            // ---------------- Owned Value Object: CrewInformation ----------------
            builder.OwnsOne(v => v.CrewInformation, ci =>
            {
                // Scalars inside CrewInformation
                ci.Property(c => c.CaptainName)
                  .HasMaxLength(200)
                  .IsRequired();

                ci.Property(c => c.CrewMembersNumber);

                // -------- Owned Collection: CrewMembers (inside CrewInformation) --------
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

                // If SecurityOfficers is not persisted, ignore it here
                ci.Ignore(c => c.SecurityOfficers);
            });
        }
    }
}