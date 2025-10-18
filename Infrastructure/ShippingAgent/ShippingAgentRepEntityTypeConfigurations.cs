using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Infrastructure.ShippingAgents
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

            // -------- Navigation: Org (many reps to one org) --------
            builder.HasOne(r => r.Org)
                   .WithMany()
                   .HasForeignKey("OrgTaxNumber")
                   .HasPrincipalKey(o => o.Id)
                   .OnDelete(DeleteBehavior.Restrict);

            // Explicit FK column for Org
            builder.Property<TaxNumber>("OrgTaxNumber")
                   .HasConversion(t => t.AsString(), s => new TaxNumber(s))
                   .HasMaxLength(50)
                   .IsRequired();

            // -------- Navigation: ScalingRequest (Owned VO if needed) --------
            builder.OwnsOne(r => r.ScalingRequest, sr =>
            {
                
            });
        }
    }
}
