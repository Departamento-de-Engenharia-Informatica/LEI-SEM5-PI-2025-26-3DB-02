using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.ShippingAgent
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="ShippingAgentOrg"/> aggregate root.
    /// </summary>
    internal class ShippingAgentOrgEntityTypeConfiguration : IEntityTypeConfiguration<ShippingAgentOrg>
    {
        public void Configure(EntityTypeBuilder<ShippingAgentOrg> builder)
        {
            // -------- Table --------
            builder.ToTable("ShippingAgentOrgs");

            // -------- Primary Key --------
            builder.HasKey(o => o.Id);

            builder.Property(o => o.Id)
                .HasConversion(id => id.AsString(),
                    s => new TaxNumber(s))
                .HasColumnName("TaxNumber")
                .HasMaxLength(50)
                .ValueGeneratedNever();

            // -------- Value Object: Name --------
            builder.Property(o => o.Name)
                .HasConversion(n => n.AsString(),
                    s => new Name(s))
                .HasColumnName("Name")
                .HasMaxLength(200)
                .IsRequired();

            // -------- Owned Value Object: Address --------
            builder.OwnsOne(o => o.Address, addr =>
            {
                addr.Property(a => a.Street).HasColumnName("Street").HasMaxLength(200).IsRequired();
                addr.Property(a => a.City).HasColumnName("City").HasMaxLength(100).IsRequired();
                addr.Property(a => a.Country).HasColumnName("Country").HasMaxLength(100).IsRequired();
            });

        }
    }
}