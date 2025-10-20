using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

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

            // --- Primary Key: IMO ---
            builder.HasKey(v => v.Id);
            
            builder.Property(v => v.Id)
                .HasConversion(
                    imo => imo.Number,        // store as int
                    number => new Imo(number)) // read back into Imo
                .IsRequired();
            
            // --- Name as value object ---
            builder.Property(v => v.Name)
                .HasConversion(
                    name => name.ToString(),
                    str => new Name(str))
                .HasMaxLength(200)
                .IsRequired();
            
            // --- Description ---
            builder.Property(v => v.Description)
                .IsRequired()
                .HasMaxLength(500);
            
            // --- Priority (Enum) ---
            builder.Property(d => d.Priority)
                .HasConversion<string>()
                .IsRequired();
            
            // --- Operator as value object ---
            builder.Property(v => v.Operator)
                .HasConversion(
                    op => op.ToString(),
                    str => new Name(str))
                .HasMaxLength(200)
                .IsRequired();

            // --- Relationship: Vessel → VesselType ---
            builder.HasOne(v => v.VesselType)
                .WithMany()
                .HasForeignKey("VesselTypeId")
                .IsRequired();
            
            // --- Relationship: Vessel → ShippingAgentOrg ---
            builder.HasOne(v => v.Owner)
                .WithMany()
                .HasForeignKey("ShippingAgentOrgId")
                .IsRequired();
        }
    }
}