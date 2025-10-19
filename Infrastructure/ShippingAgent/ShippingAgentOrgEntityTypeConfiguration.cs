using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Domain.ShippingAgent;

namespace APBA_PortManagementAPI.Infrastructure.ShippingAgents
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

            // -------- Navigation: Vessels (Many-to-Many) --------
            // -------- Navigation: Vessels (Many-to-Many) --------
            builder
                .HasMany(o => o.Vessels)
                .WithMany()
                .UsingEntity<Dictionary<string, object>>(
                    "ShippingAgentOrgVessels",
                    right => right
                        .HasOne<Vessel>()
                        .WithMany()
                        .HasForeignKey("VesselId") 
                        .HasPrincipalKey(v => v.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    left => left
                        .HasOne<ShippingAgentOrg>()
                        .WithMany()
                        .HasForeignKey("OrgTaxNumber")
                        .HasPrincipalKey(o => o.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    j =>
                    {
                        j.ToTable("ShippingAgentOrgVessels");

                        // OrgTaxNumber (TaxNumber VO) -> string
                        j.Property<TaxNumber>("OrgTaxNumber")
                            .HasConversion(t => t.AsString(), s => new TaxNumber(s))
                            .HasMaxLength(50)
                            .IsRequired();

                        // VesselId (Imo VO)
                        j.Property<Imo>("VesselId")
                            .HasConversion(
                                imo => imo.Number,          // store int in database
                                num => new Imo(num))        // read int and wrap into VO
                            .IsRequired();


                        j.HasKey("OrgTaxNumber", "VesselId");
                    });

            // Backing field configuration (for EF field access)
            var vesselNav = builder.Metadata.FindNavigation(nameof(ShippingAgentOrg.Vessels));
            if (vesselNav != null)
            {
                vesselNav.SetField(nameof(ShippingAgentOrg.Vessels));
                vesselNav.SetPropertyAccessMode(PropertyAccessMode.Field);
            }

            // -------- Relationship: Agent Representatives (Many-to-Many) --------
            // Even though AgentReps is a separate aggregate, we can model association through a join table
            builder
                .HasMany(o => o.AgentReps)
                .WithMany()
                .UsingEntity<Dictionary<string, object>>(
                    "ShippingAgentOrgReps",
                    right => right
                        .HasOne<ShippingAgentRep>()
                        .WithMany()
                        .HasForeignKey("RepCitizenId")
                        .HasPrincipalKey(r => r.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    left => left
                        .HasOne<ShippingAgentOrg>()
                        .WithMany()
                        .HasForeignKey("OrgTaxNumber")
                        .HasPrincipalKey(o => o.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    j =>
                    {
                        j.ToTable("ShippingAgentOrgReps");

                        j.Property<TaxNumber>("OrgTaxNumber")
                            .HasConversion(t => t.AsString(), s => new TaxNumber(s))
                            .HasMaxLength(50)
                            .IsRequired();

                        j.Property<CitizenId>("RepCitizenId")
                            .HasConversion(id => id.AsString(), s => new CitizenId(s))
                            .HasMaxLength(50)
                            .IsRequired();

                        j.HasKey("OrgTaxNumber", "RepCitizenId");
                    });

            var repNav = builder.Metadata.FindNavigation(nameof(ShippingAgentOrg.AgentReps));
            if (repNav != null)
            {
                repNav.SetField(nameof(ShippingAgentOrg.AgentReps));
                repNav.SetPropertyAccessMode(PropertyAccessMode.Field);
            }
        }
    }
}