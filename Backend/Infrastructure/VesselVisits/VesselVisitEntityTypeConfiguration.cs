using APBA_PortManagementAPI.Domain.CargoManifests;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.ValueObjects;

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
            
            // Assigned Representative
            builder.Property(v => v.Representative)
                .HasConversion(c => c.AsString(),
                    s => new CitizenId(s))
                .HasColumnName("RepresentativeId")
                .IsRequired();
            
            // Assigned Vessel
            builder.Property(v => v.VesselId)
                .HasConversion(imo => imo.Number, n => new Imo(n))
                .HasColumnName("VesselImo")
                .IsRequired();
                
                
            
            // ---------------- Table Mapping ----------------
            builder.ToTable("VesselVisits");

            // ---------------- Relationship: Cargo Manifests ----------------
            builder.HasMany(v => v.CargoManifests)
                .WithOne()
                .HasForeignKey("VesselVisitId")
                .HasPrincipalKey(v => v.Id)
                .OnDelete(DeleteBehavior.Cascade);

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
                    cm.ToTable("CrewMembers");
                    
                    cm.Property(x => x.Id)
                        .HasConversion(id => id.AsString(), s => new CitizenId(s))
                        .IsRequired();
                    
                    cm.HasKey("VesselVisitId", nameof(CrewMember.Id));
                    
                    cm.OwnsOne(x => x.Name, n =>
                    {
                        n.Property(p => p.FirstName).HasMaxLength(100).IsRequired();
                        n.Property(p => p.LastName).HasMaxLength(100).IsRequired();
                    });

                    cm.Property(x => x.Nationality).HasMaxLength(100).IsRequired();
                });
                
                ci.OwnsMany(c => c.SecurityOfficers, so =>
                {
                    so.WithOwner().HasForeignKey("VesselVisitId");

                    so.Property<int>("Id");  
                    so.HasKey("Id");
                    
                    so.Property(x => x.FirstName)
                        .HasMaxLength(100)
                        .IsRequired();

                    so.Property(x => x.LastName)
                        .HasMaxLength(100)
                        .IsRequired();

                    so.ToTable("SecurityOfficers");
                });
            });
        }
    }
}