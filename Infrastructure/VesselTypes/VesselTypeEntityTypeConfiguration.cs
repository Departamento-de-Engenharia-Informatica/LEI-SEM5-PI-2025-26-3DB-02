using APBA_PortManagementAPI.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Infrastructure.VesselTypes
{
    internal class VesselTypeEntityTypeConfiguration : IEntityTypeConfiguration<VesselType>
    {
        public void Configure(EntityTypeBuilder<VesselType> builder)
        {
            builder.HasKey(v => v.Id);

            // Convert Name VO to string
            builder.Property(v => v.Id)
                .HasConversion(
                    name => name.AsString(),  // Name -> string
                    str => new Name(str)      // string -> Name
                )
                .IsRequired();

            builder.Property(vt => vt.Description)
                .IsRequired()
                .HasMaxLength(500);

            // Configure owned property: Dimension
            builder.OwnsOne(vt => vt.Dimension, dim =>
            {
                dim.Property(d => d.Length).HasColumnName("Length");
                dim.Property(d => d.Width).HasColumnName("Width");
                dim.Property(d => d.Height).HasColumnName("Height");
            });

            // Configure owned property: MaxCapacity (TeuCapacity)
            builder.OwnsOne(vt => vt.MaxCapacity, cap =>
            {
                cap.Property(c => c.Capacity)
                    .HasColumnName("MaxCapacity")
                    .IsRequired();
            });

        }
    }
}