using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.StorageAreas
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="StorageArea"/> aggregate.
    /// </summary>
    /// <remarks>
    /// Defines how <see cref="StorageArea"/> and its value objects are mapped to the database.
    /// Includes conversions for strongly-typed identifiers and owned value objects like
    /// <see cref="TeuCapacity"/> and <see cref="Location"/>.
    /// </remarks>
    internal class StorageAreaEntityTypeConfiguration : IEntityTypeConfiguration<StorageArea>
    {
        /// <summary>
        /// Configures the entity mapping for <see cref="StorageArea"/>.
        /// </summary>
        /// <param name="builder">The <see cref="EntityTypeBuilder{StorageArea}"/> used to configure the entity.</param>
        public void Configure(EntityTypeBuilder<StorageArea> builder)
        {
            // ---------------- Primary Key (StringId<StorageArea> → string) ----------------
            builder.HasKey(sa => sa.Id);

            builder.Property(sa => sa.Id)
                .HasConversion(
                    id => id.AsString(),               // Value object → string (DB)
                    value => new StringId<StorageArea>(value) // string → value object (runtime)
                )
                .ValueGeneratedNever(); // IDs are provided, not auto-generated

            // ---------------- Enum Conversion: StorageType ----------------
            builder.Property(sa => sa.Type)
                .HasConversion<string>() // Store enum as string (e.g., "YARD", "WAREHOUSE")
                .IsRequired();

            // ---------------- Owned Value Object: MaximumCapacity ----------------
            builder.OwnsOne(sa => sa.MaximumCapacity, capacity =>
            {
                capacity.Property(c => c.Capacity)
                    .HasColumnName("MaximumCapacity")
                    .IsRequired();
            });

            // ---------------- Owned Value Object: CurrentOccupancy ----------------
            builder.OwnsOne(sa => sa.CurrentOccupancy, occupancy =>
            {
                occupancy.Property(o => o.Capacity)
                    .HasColumnName("CurrentOccupancy")
                    .IsRequired();
            });

            // ---------------- Owned Value Object: Location ----------------
            builder.OwnsOne(sa => sa.Location, location =>
            {
                location.Property(l => l.TerminalName)
                    .HasColumnName("Terminal")
                    .HasMaxLength(100)
                    .IsRequired();

                location.Property(l => l.BerthCode)
                    .HasColumnName("Berth")
                    .HasMaxLength(100)
                    .IsRequired();
            });

            // ---------------- Complementary Information ----------------
            builder.Property(sa => sa.ComplementaryInformation)
                .HasMaxLength(500)
                .IsRequired(false);

            // ---------------- Docks Configuration ----------------
            builder.HasMany(sa => sa.Docks)
                .WithMany()
                .UsingEntity<Dictionary<string, object>>(
                    "StorageAreaDock",
                    right => right
                        .HasOne<Dock>()
                        .WithMany()
                        .HasForeignKey("DockId")
                        .HasPrincipalKey(dock => dock.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    left => left
                        .HasOne<StorageArea>()
                        .WithMany()
                        .HasForeignKey("StorageAreaId")
                        .HasPrincipalKey(sa => sa.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    
                    j =>
                    {
                        j.ToTable("StorageAreaDock");
                        
                        j.Property<StringId<Dock>>("DockId")
                            .HasConversion(id => id.AsString(), s => new StringId<Dock>(s))
                            .HasColumnName("DockId")
                            .HasMaxLength(100)
                            .IsRequired();
                        
                        j.Property<StringId<StorageArea>>("StorageAreaId")
                            .HasConversion(id => id.AsString(), s => new StringId<StorageArea>(s))
                            .HasColumnName("StorageAreaId")
                            .HasMaxLength(100)
                            .IsRequired();
                        
                        j.HasKey("DockId", "StorageAreaId");
                    });

            // ---------------- Table Configuration ----------------
            builder.ToTable("StorageAreas");
        }
    }
}
