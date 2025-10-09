using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Infrastructure.Vessels
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="Vessel"/> aggregate.
    /// </summary>
    /// <remarks>
    /// Defines how the <see cref="Vessel"/> entity and its value objects are mapped to the database.
    /// Includes conversions for strongly-typed identifiers and relationships with <see cref="VesselType"/>.
    /// </remarks>
    internal class VesselEntityTypeConfiguration : IEntityTypeConfiguration<Vessel>
    {
        /// <summary>
        /// Configures the entity mapping for <see cref="Vessel"/>.
        /// </summary>
        /// <param name="builder">The <see cref="EntityTypeBuilder{Vessel}"/> used to configure the entity.</param>
        public void Configure(EntityTypeBuilder<Vessel> builder)
        {
            // --- Primary Key Conversion (IMO <-> string) ---
            builder.Property(v => v.Id)
                .HasConversion(
                    imo => imo.AsString(),    // Convert IMO value object → string (for database)
                    value => new Imo(value)   // Convert string → IMO value object (on retrieval)
                );

            // --- Relationship: Vessel → VesselType ---
            builder.HasOne(v => v.VesselType)
                .WithMany()                     // No navigation back from VesselType
                .HasForeignKey("VesselTypeId")  // Foreign key column in Vessel table
                .IsRequired();                  // Relationship is mandatory

            // --- Description field configuration ---
            builder.Property(v => v.Description)
                .IsRequired()                   // Must not be null
                .HasMaxLength(500);             // Limit column size for consistency and performance
        }
    }
}