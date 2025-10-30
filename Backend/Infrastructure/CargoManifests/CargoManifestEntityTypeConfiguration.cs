using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.CargoManifests
{
    /// <summary>
    /// EF Core configuration for the <see cref="CargoManifest"/> aggregate.
    /// Uses composite PK (VesselVisitId, ID) so the same manifest ID can repeat across visits.
    /// </summary>
    public class CargoManifestEntityTypeConfiguration : IEntityTypeConfiguration<CargoManifest>
    {
        public void Configure(EntityTypeBuilder<CargoManifest> builder)
        {
            // ---------------- Table ----------------
            builder.ToTable("CargoManifests");

            // ---------------- Shadow FK to owner (VesselVisit) ----------------
            builder.Property<StringId<VesselVisit>>("VesselVisitId")
                   .HasConversion(id => id.AsString(), s => new StringId<VesselVisit>(s))
                   .IsRequired();

            // ---------------- Manifest Id (strong-typed) ----------------
            builder.Property(m => m.Id)
                   .HasConversion(id => id.AsString(), s => new StringId<CargoManifest>(s))
                   .IsRequired();

            // ---------------- Composite PK ----------------
            builder.HasKey("VesselVisitId", nameof(CargoManifest.Id));

            // ---------------- Relationship to VesselVisit ----------------
            builder.HasOne<VesselVisit>()                               // principal
                   .WithMany(v => v.CargoManifests)                      // collection on owner
                   .HasForeignKey("VesselVisitId")                       // FK column (shadow)
                   .HasPrincipalKey(v => v.Id)                           // principal key (strong-typed)
                   .OnDelete(DeleteBehavior.Cascade);

            // ---------------- Basic properties ----------------
            builder.Property<string>("Description").IsRequired();
            builder.Property<CargoType>("CargoType").IsRequired();

            // ---------------- Owned collection: Containers ----------------
            builder.OwnsMany(m => m.Containers, cb =>
            {
                cb.ToTable("Containers");

                // FK composta para o dono (tem de repetir a PK do dono)
                cb.WithOwner()
                  .HasForeignKey("VesselVisitId", "CargoManifestId");

                // Mapeia o Id do container (ISO 6346)
                cb.Property(c => c.Id)
                  .HasConversion(id => id.AsString(), s => new ContainerId(s))
                  .IsRequired();

                // PK do container: (VesselVisitId, CargoManifestId, ContainerId)
                cb.HasKey("VesselVisitId", "CargoManifestId", nameof(Container.Id));

                // Owned VO: Space (Row, Bay, Tier)
                cb.OwnsOne(c => c.Space, sb =>
                {
                    sb.Property(s => s.Row).HasColumnName("Space_Row");
                    sb.Property(s => s.Bay).HasColumnName("Space_Bay");
                    sb.Property(s => s.Tier).HasColumnName("Space_Tier");
                });

                // ---------------- Additional Properties ----------------
                cb.Property<string>("Description")
                    .HasColumnName("Description");
            });
        }
    }
}