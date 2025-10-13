using APBA_PortManagementAPI.Domain.CargoManifests;
using APBA_PortManagementAPI.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Infrastructure.CargoManifests
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="CargoManifest"/> aggregate.
    /// Defines how the entity and its owned types are mapped to the database schema.
    /// </summary>
    public class CargoManifestEntityTypeConfiguration : IEntityTypeConfiguration<CargoManifest>
    {
        /// <summary>
        /// Configures the <see cref="CargoManifest"/> entity, including its properties,
        /// conversions, and owned collections (containers).
        /// </summary>
        /// <param name="builder">
        /// The <see cref="EntityTypeBuilder{TEntity}"/> used to configure the entity.
        /// </param>
        public void Configure(EntityTypeBuilder<CargoManifest> builder)
        {
            // ---------------- Primary Key ----------------
            builder.HasKey(c => c.Id);

            builder.Property(c => c.Id)
                .HasConversion(
                    id => id.AsString(),
                    s => new StringId<CargoManifest>(s))
                .ValueGeneratedNever();

            // ---------------- Basic Properties ----------------
            builder.Property<string>("Description")
                .IsRequired();

            builder.Property<CargoType>("CargoType")
                .IsRequired();

            // ---------------- Owned Collection: Containers ----------------
            // EF Core maps the backing field "_containers" as an owned entity collection
            builder.OwnsMany(c => c._containers, cb =>
            {
                cb.WithOwner()
                    .HasForeignKey("CargoManifestId");

                // Configure the primary key for each container
                cb.Property(c => c.Id)
                    .HasConversion(
                        id => id.AsString(),
                        s => new ContainerId(s))
                    .ValueGeneratedNever();

                cb.HasKey(c => c.Id);

                // ---------------- Owned Value Object: Space ----------------
                cb.OwnsOne(c => c.Space, sb =>
                {
                    sb.Property(s => s.Row)
                        .HasColumnName("Space_Row");

                    sb.Property(s => s.Bay)
                        .HasColumnName("Space_Bay");

                    sb.Property(s => s.Tier)
                        .HasColumnName("Space_Tier");
                });

                // ---------------- Additional Properties ----------------
                cb.Property<string>("Description")
                    .HasColumnName("Description");

                // ---------------- Table Mapping ----------------
                cb.ToTable("Containers");
            });
        }
    }
}