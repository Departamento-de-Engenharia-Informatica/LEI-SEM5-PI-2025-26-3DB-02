using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Infrastructure.Docks
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="Dock"/> aggregate.
    /// Configures keys, scalar properties, value objects (owned types), and relationships:
    /// - 1:N <c>Dock → Resource</c> via a shadow foreign key.
    /// - M:N <c>Dock ↔ VesselType</c> via an explicit join table.
    /// </summary>
    internal class DockEntityTypeConfiguration : IEntityTypeConfiguration<Dock>
    {
        public void Configure(EntityTypeBuilder<Dock> builder)
        {
            // ---------- Primary Key ----------
            builder.HasKey(d => d.Id);

            builder.Property(d => d.Id)
                   .HasConversion(id => id.AsString(),
                                  s  => new StringId<Dock>(s))
                   .ValueGeneratedNever();

            // ---------- Scalar properties ----------
            builder.Property(d => d.LengthM).IsRequired();
            builder.Property(d => d.DepthM).IsRequired();
            builder.Property(d => d.MaxDraftM).IsRequired();

            builder.Property(d => d.Availability)
                   .HasConversion<string>()
                   .IsRequired();

            // ---------- Value Object: Name ----------
            builder.Property(d => d.Name)
                   .HasConversion(n => n.AsString(),
                                  s => new Name(s))
                   .HasColumnName("Name")
                   .HasMaxLength(200)
                   .IsRequired();

            // ---------- Owned Value Object: Location ----------
            builder.OwnsOne(d => d.Location, loc =>
            {
                loc.Property(l => l.TerminalName).HasColumnName("Terminal").HasMaxLength(100).IsRequired();
                loc.Property(l => l.BerthCode).   HasColumnName("Berth").   HasMaxLength(100).IsRequired();
            });

            // ---------- Owned Value Object: UnavailabilityWindow ----------
            builder.OwnsOne(d => d.UnavailabilityWindow, uw =>
            {
                uw.Property(u => u.Start). HasColumnName("Unavail_StartUtc");
                uw.Property(u => u.End).   HasColumnName("Unavail_EndUtc");
                uw.Property(u => u.Reason).HasColumnName("Unavail_Reason").HasMaxLength(250);
                uw.Property(u => u.Kind).  HasConversion<string>().HasColumnName("Unavail_Kind");
            });

            builder.ToTable("Docks");

            // =====================================================================
            // 1:N Dock -> Resources
            // - Resource uses a shadow FK named "DockId" (type: StringId<Dock>), mapped in the Resource configuration.
            // - No navigation on Resource (WithOne()).
            // =====================================================================
            builder.HasMany(d => d.Resources)
                   .WithOne()
                   .HasForeignKey("DockId")
                   .OnDelete(DeleteBehavior.Restrict)
                   .HasConstraintName("FK_Resources_Docks_DockId");

            // Backing field + field access for the collection
            var nav = builder.Metadata.FindNavigation(nameof(Dock.Resources));
            nav?.SetField("_resources");
            nav?.SetPropertyAccessMode(PropertyAccessMode.Field);

            // ---------- M:N Dock <-> VesselType ----------
            builder
                .HasMany(d => d.AllowedVesselTypes)
                .WithMany()
                .UsingEntity<Dictionary<string, object>>(
                    "DockAllowedVesselTypes",
                    right => right
                        .HasOne<VesselType>()
                        .WithMany()
                        .HasForeignKey("VesselTypeId")
                        .HasPrincipalKey(vt => vt.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    left => left
                        .HasOne<Dock>()
                        .WithMany()
                        .HasForeignKey("DockId")
                        .HasPrincipalKey(d => d.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    j =>
                    {
                        j.ToTable("DockAllowedVesselTypes");

                        j.Property<StringId<Dock>>("DockId")
                         .HasConversion(id => id.AsString(), s => new StringId<Dock>(s))
                         .HasColumnName("DockId")
                         .HasMaxLength(100)
                         .IsRequired();

                        j.Property<Name>("VesselTypeId")
                         .HasConversion(name => name.AsString(), s => new Name(s))
                         .HasColumnName("VesselTypeId")
                         .HasMaxLength(200)
                         .IsRequired();

                        j.HasKey("DockId", "VesselTypeId");
                    });
        }
    }
}
