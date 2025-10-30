using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgentRep.Nested;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.ShippingAgent
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="ShippingAgentRep"/> aggregate root.
    /// </summary>
    internal class ShippingAgentRepEntityTypeConfiguration : IEntityTypeConfiguration<ShippingAgentRep>
    {
        public void Configure(EntityTypeBuilder<ShippingAgentRep> builder)
        {
            // -------- Table --------
            builder.ToTable("ShippingAgentReps");

            // -------- Primary Key --------
            builder.HasKey(r => r.Id);

            builder.Property(r => r.Id)
                   .HasConversion(id => id.AsString(),
                                  s => new CitizenId(s))
                   .HasColumnName("CitizenId")
                   .HasMaxLength(50)
                   .ValueGeneratedNever();

            // -------- Value Object: Name --------
            builder.Property(r => r.Name)
                   .HasConversion(n => n.AsString(),
                                  s => new Name(s))
                   .HasColumnName("Name")
                   .HasMaxLength(200)
                   .IsRequired();

            // -------- Scalar: Nationality --------
            builder.Property(r => r.Nationality)
                   .HasMaxLength(100)
                   .IsRequired();

            // -------- Value Object: OrgTaxNumber --------
            builder.Property(r => r.OrgTaxNumber)
                .HasConversion(t => t.AsString(),
                    s => new TaxNumber(s))
                .HasColumnName("OrgTaxNumber")
                .HasMaxLength(100)
                .IsRequired();

            
            // -------- Navigation: ScalingRequest (Owned VO) --------
            builder.OwnsOne(r => r.ScalingRequest, sr =>
            {
                // Map the ID of ScalingRequest
                sr.Property(s => s.Id)
                    .HasConversion(id => id.AsString(),
                        s => new StringId<ScalingRequest>(s))
                    .HasColumnName("ScalingRequestId")
                    .IsRequired();

                // Map other properties if needed
                sr.Property(s => s.Description)
                    .HasColumnName("ScalingRequestDescription")
                    .HasMaxLength(500);

                sr.Property(s => s.Status)
                    .HasColumnName("ScalingRequestStatus")
                    .HasConversion<string>()
                    .IsRequired();
            });

        }
    }
}
