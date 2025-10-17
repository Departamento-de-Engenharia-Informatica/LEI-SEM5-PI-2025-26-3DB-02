using APBA_PortManagementAPI.Domain.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.ShippingAgent;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Infrastructure.ShippingAgent
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="ShippingAgentOrg"/> aggregate root.
    /// Configures ShippingAgentOrg, ShippingAgentRep, and ScalingRequest for database mapping.
    /// </summary>
    internal class ShippingAgentEntityTypeConfiguration : IEntityTypeConfiguration<ShippingAgentOrg>
    {
        public void Configure(EntityTypeBuilder<ShippingAgentOrg> builder)
        {
            // ---------------- Primary Key ----------------
            builder.HasKey(org => org.Id);

            builder.Property(org => org.Id)
                .HasConversion(
                    id => id.AsString(),
                    value => new TaxNumber(value))
                .ValueGeneratedNever();

            // ---------------- Name (Value Object) ----------------
            builder.Property(org => org.Name)
                .HasConversion(
                    name => name.AsString(),
                    value => new Name(value))
                .HasMaxLength(200)
                .IsRequired();

            // ---------------- Address (Value Object) ----------------
            builder.OwnsOne(org => org.Address, addr =>
            {
                addr.Property(a => a.Street)
                    .HasMaxLength(200)
                    .IsRequired();

                addr.Property(a => a.City)
                    .HasMaxLength(100)
                    .IsRequired();

                addr.Property(a => a.PostalCode)
                    .HasMaxLength(20)
                    .IsRequired();

                addr.Property(a => a.Country)
                    .HasMaxLength(100)
                    .IsRequired();
            });

            // ---------------- Vessels (Owned Collection) ----------------
            builder.HasMany(org => org.Vessels)
                .WithOne()
                .HasForeignKey("ShippingAgentOrgId");
            
            /*
            builder.OwnsMany(org => org.Vessels, v =>
            {
                v.ToTable("ShippingAgentOrgVessels");
                v.WithOwner().HasForeignKey("ShippingAgentOrgId");

                // Configure Vessel primary key (IMO)
                v.HasKey("Id");
                v.Property(vessel => vessel.Id)
                    .HasConversion(
                        imo => imo.AsString(),
                        s => new Imo(s))
                    .ValueGeneratedNever();

                // Name (Value Object)
                v.Property(vessel => vessel.Name)
                    .HasConversion(
                        n => n.AsString(),
                        s => new Name(s))
                    .HasMaxLength(200)
                    .IsRequired();

                // Description
                v.Property(vessel => vessel.Description)
                    .HasMaxLength(500)
                    .IsRequired();

                // VesselType relationship
                v.HasOne(vessel => vessel.VesselType)
                    .WithMany()
                    .HasForeignKey("VesselTypeId")
                    .IsRequired();
            });
            */

            // ---------------- ShippingAgentReps (Owned Collection) ----------------
            builder.OwnsMany(org => org.ShippingAgentReps, rep =>
            {
                rep.ToTable("ShippingAgentReps");
                rep.WithOwner().HasForeignKey("ShippingAgentOrgId");

                // Primary Key (CitizenId)
                rep.HasKey(r => r.Id);
                rep.Property(r => r.Id)
                   .HasConversion(
                       id => id.AsString(),
                       s => new CitizenId(s))
                   .ValueGeneratedNever();

                // Name value object
                rep.Property(r => r.Name)
                    .HasConversion(
                        n => n.AsString(),
                        s => new Name(s))
                    .HasMaxLength(200)
                    .IsRequired();

                // Nationality
                rep.Property(r => r.Nationality)
                    .HasMaxLength(50)
                    .IsRequired();

                // ---------------- ScalingRequests (Owned Entity within Rep) ----------------
                rep.OwnsOne(r => r.ScalingRequest, sr =>
                {
                    sr.ToTable("ScalingRequests"); // Optional: separate table
                    sr.WithOwner().HasForeignKey("ShippingAgentRepId");

                    sr.HasKey("Id");
                    sr.Property(s => s.Id)
                        .HasConversion(
                            id => id.AsString(),
                            s => new StringId<ScalingRequest>(s))
                        .ValueGeneratedNever();

                    sr.Property(s => s.Description)
                        .HasMaxLength(500)
                        .IsRequired();

                    sr.Property(s => s.Status)
                        .HasConversion<string>()
                        .IsRequired();
                });
            });

            // ---------------- Table Name ----------------
            builder.ToTable("ShippingAgentOrgs");
        }
    }
}
