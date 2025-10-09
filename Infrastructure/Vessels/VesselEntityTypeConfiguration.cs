using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Infrastructure.Vessels
{
    internal class VesselEntityTypeConfiguration : IEntityTypeConfiguration<Vessel>
    {
        public void Configure(EntityTypeBuilder<Vessel> builder)
        {
            builder.Property(v => v.Id)
                .HasConversion(
                    imo => imo.AsString(),    // IMO -> string
                    value => new IMO(value)   // string -> IMO
                );

            // Configure VesselType as a normal entity reference
            builder.HasOne(v => v.VesselType)
                .WithMany()
                .HasForeignKey("VesselTypeId")
                .IsRequired();

            builder.Property(v => v.Description)
                .IsRequired()
                .HasMaxLength(500);
        }
    }
}