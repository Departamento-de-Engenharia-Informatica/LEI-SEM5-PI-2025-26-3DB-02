using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselVisits;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class CargoManifestEntityTypeConfiguration : IEntityTypeConfiguration<CargoManifest>
{
    public void Configure(EntityTypeBuilder<CargoManifest> builder)
    {
        builder.HasKey(c => c.Id);

        builder.Property(c => c.Id)
            .HasConversion(
                id => id.AsString(),
                s => new StringId<CargoManifest>(s))
            .ValueGeneratedNever();

        builder.Property<string>("Description").IsRequired();
        builder.Property<CargoType>("CargoType").IsRequired();

        // 👇 Map the owned collection (EF uses the backing field _containers)
        builder.OwnsMany(c => c._containers, cb =>
        {
            cb.WithOwner().HasForeignKey("CargoManifestId");

            cb.Property(c => c.Id)
                .HasConversion(
                    id => id.AsString(),
                    s => new ContainerId(s))
                .ValueGeneratedNever();

            cb.HasKey(c => c.Id);

            cb.OwnsOne(c => c.Space, sb =>
            {
                sb.Property(s => s.Row).HasColumnName("Space_Row");
                sb.Property(s => s.Bay).HasColumnName("Space_Bay");
                sb.Property(s => s.Tier).HasColumnName("Space_Tier");
            });

            cb.Property<string>("Description").HasColumnName("Description");

            cb.ToTable("Containers");
        });
    }
}