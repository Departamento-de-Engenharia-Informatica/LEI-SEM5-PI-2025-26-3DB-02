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
            builder.ToTable("VesselTypes");

            // Use the Name value object as the primary key, stored as a string
            builder.HasKey(v => v.Id);

            builder.Property(v => v.Id)
                .HasConversion(
                    name => name.AsString(),              // from Name → string
                    str => new Name(str)                  // from string → Name
                )
                .HasColumnName("Id")
                .IsRequired()
                .HasMaxLength(200);

            builder.Property(v => v.Description)
                .IsRequired()
                .HasMaxLength(500);

            builder.OwnsOne(vt => vt.Dimension, dim =>
            {
                dim.Property(d => d.Length).HasColumnName("Length").IsRequired();
                dim.Property(d => d.Width).HasColumnName("Width").IsRequired();
                dim.Property(d => d.Height).HasColumnName("Height").IsRequired();
            });

            builder.OwnsOne(vt => vt.MaxCapacity, cap =>
            {
                cap.Property(c => c.Capacity)
                    .HasColumnName("MaxCapacity")
                    .IsRequired();
            });

            builder.Navigation(vt => vt.Dimension).IsRequired();
            builder.Navigation(vt => vt.MaxCapacity).IsRequired();
        }
    }
}