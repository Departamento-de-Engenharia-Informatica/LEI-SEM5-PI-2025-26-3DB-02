using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.VesselTypes
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="VesselType"/> entity.
    /// Defines how vessel type data and its value objects are mapped to the database.
    /// </summary>
    internal class VesselTypeEntityTypeConfiguration : IEntityTypeConfiguration<VesselType>
    {
        /// <summary>
        /// Configures the <see cref="VesselType"/> entity, including its primary key,
        /// owned value objects, and column mappings.
        /// </summary>
        /// <param name="builder">
        /// The <see cref="EntityTypeBuilder{TEntity}"/> used to configure the vessel type entity.
        /// </param>
        public void Configure(EntityTypeBuilder<VesselType> builder)
        {
            // ---------------- Table Mapping ----------------
            builder.ToTable("VesselTypes");

            // ---------------- Primary Key ----------------
            // The Name value object acts as the strong-typed identifier for VesselType.
            builder.HasKey(v => v.Id);

            builder.Property(v => v.Id)
                .HasConversion(
                    name => name.AsString(),  // From Name → string (for storage)
                    str => new Name(str))     // From string → Name (for domain model)
                .HasColumnName("Id")
                .IsRequired()
                .HasMaxLength(200);

            builder.HasIndex(v => v.Id).HasDatabaseName("IX_VesselTypes_Id");

            // ---------------- Basic Properties ----------------
            builder.Property(v => v.Description)
                .IsRequired()
                .HasMaxLength(500);

            // ---------------- Owned Value Object: Dimension ----------------
            builder.OwnsOne(vt => vt.Dimension, dim =>
            {
                dim.Property(d => d.Length)
                   .HasColumnName("Length")
                   .IsRequired();

                dim.Property(d => d.Width)
                   .HasColumnName("Width")
                   .IsRequired();

                dim.Property(d => d.Height)
                   .HasColumnName("Height")
                   .IsRequired();
            });

            // ---------------- Owned Value Object: MaxCapacity ----------------
            builder.OwnsOne(vt => vt.MaxCapacity, cap =>
            {
                cap.Property(c => c.Capacity)
                   .HasColumnName("MaxCapacity")
                   .IsRequired();
            });

            // ---------------- Navigation Requirements ----------------
            builder.Navigation(vt => vt.Dimension)
                   .IsRequired();

            builder.Navigation(vt => vt.MaxCapacity)
                   .IsRequired();
        }
    }
}