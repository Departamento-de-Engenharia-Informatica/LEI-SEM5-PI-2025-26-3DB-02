using APBA_PortManagementAPI.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Infrastructure.VesselTypes
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="VesselType"/> aggregate.
    /// </summary>
    /// <remarks>
    /// Defines how the <see cref="VesselType"/> entity and its value objects are mapped to the database.
    /// Includes conversions for strongly-typed identifiers (<see cref="Name"/>),
    /// and configuration of owned types (<see cref="VesselDimension"/> and <see cref="TeuCapacity"/>).
    /// </remarks>
    internal class VesselTypeEntityTypeConfiguration : IEntityTypeConfiguration<VesselType>
    {
        /// <summary>
        /// Configures the database mapping for <see cref="VesselType"/>.
        /// </summary>
        /// <param name="builder">The EF Core builder used to configure the entity.</param>
        public void Configure(EntityTypeBuilder<VesselType> builder)
        {
            // --- Primary Key ---
            builder.HasKey(v => v.Id);

            // --- Conversion for strongly-typed Name VO ---
            builder.Property(v => v.Id)
                .HasConversion(
                    name => name.AsString(),  // Convert Name → string (for database storage)
                    str => new Name(str)      // Convert string → Name (when loading entity)
                )
                .IsRequired();

            // --- Description field ---
            builder.Property(vt => vt.Description)
                .IsRequired()
                .HasMaxLength(500);

            // --- Owned type: VesselDimension ---
            builder.OwnsOne(vt => vt.Dimension, dim =>
            {
                dim.Property(d => d.Length).HasColumnName("Length");
                dim.Property(d => d.Width).HasColumnName("Width");
                dim.Property(d => d.Height).HasColumnName("Height");
            });

            // --- Owned type: TeuCapacity (as MaxCapacity) ---
            builder.OwnsOne(vt => vt.MaxCapacity, cap =>
            {
                cap.Property(c => c.Capacity)
                    .HasColumnName("MaxCapacity")
                    .IsRequired();
            });
        }
    }
}