using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Infrastructure.Vessels
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="Vessel"/> aggregate.
    /// </summary>
    internal class VesselEntityTypeConfiguration : IEntityTypeConfiguration<Vessel>
    {
        public void Configure(EntityTypeBuilder<Vessel> builder)
        {
            // --- Table name ---
            builder.ToTable("Vessels");

            // --- Primary Key: IMO as string ---
            builder.HasKey(v => v.Id);
            
            builder.Property(v => v.Id)
                .HasConversion(
                    imo => imo.Number,         // <- store actual string
                    value => new Imo(value)    // <- reconstruct Imo
                )
                .IsRequired()
                .HasMaxLength(20);
            
            // --- Name as value object ---
            builder.Property(v => v.Name)
                .HasConversion(
                    name => name.AsString(),   // Name → string
                    str => new Name(str))      // string → Name
                .HasColumnName("Name")
                .IsRequired()
                .HasMaxLength(200);

            // --- Description ---
            builder.Property(v => v.Description)
                .IsRequired()
                .HasMaxLength(500);

            // --- Relationship: Vessel → VesselType ---
            builder.HasOne(v => v.VesselType)
                .WithMany()
                .HasForeignKey("VesselTypeId") // shadow FK property
                .IsRequired();
        }
    }
}
