using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.Resources;

namespace APBA_PortManagementAPI.Infrastructure.Docks
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="Dock"/> entity.
    /// </summary>
    internal class DockEntityTypeConfiguration : IEntityTypeConfiguration<Dock>
    {
        /// <summary>
        /// Configures the <see cref="Dock"/> entity, including primary key, value objects,
        /// owned collections, and relationships.
        /// </summary>
        /// <param name="builder">
        /// The <see cref="EntityTypeBuilder{TEntity}"/> used to configure the dock entity.
        /// </param>
        public void Configure(EntityTypeBuilder<Dock> builder)
        {
            // -------- Primary Key --------
            builder.HasKey(d => d.Id);

            builder.Property(d => d.Id)
                   .HasConversion(id => id.AsString(),
                                  s  => new StringId<Dock>(s))
                   .ValueGeneratedNever();

            // -------- Scalars --------
            builder.Property(d => d.LengthM).IsRequired();
            builder.Property(d => d.DepthM).IsRequired();
            builder.Property(d => d.MaxDraftM).IsRequired();

            builder.Property(d => d.Availability)
                   .HasConversion<string>()
                   .IsRequired();

            // -------- VO: Name --------
            builder.Property(d => d.Name)
                   .HasConversion(n => n.AsString(),
                                  s => new Name(s))
                   .HasColumnName("Name")
                   .HasMaxLength(200)
                   .IsRequired();

            // -------- Owned VO: Location --------
            builder.OwnsOne(d => d.Location, loc =>
            {
                loc.Property(l => l.TerminalName).HasColumnName("Terminal").HasMaxLength(100).IsRequired();
                loc.Property(l => l.BerthCode).   HasColumnName("Berth").   HasMaxLength(100).IsRequired();
            });

            // -------- Owned VO: UnavailabilityWindow --------
            builder.OwnsOne(d => d.UnavailabilityWindow, uw =>
            {
                uw.Property(u => u.Start). HasColumnName("Unavail_StartUtc");
                uw.Property(u => u.End).   HasColumnName("Unavail_EndUtc");
                uw.Property(u => u.Reason).HasColumnName("Unavail_Reason").HasMaxLength(250);
                uw.Property(u => u.Kind).  HasConversion<string>().HasColumnName("Unavail_Kind");
            });

            builder.ToTable("Docks");
            
            // Dock <-> Resource 
            builder
                .HasMany(d => d.Resources)
                .WithMany()
                .UsingEntity<Dictionary<string, object>>(
                    "DockResources",
                    right => right
                        .HasOne<Resource>()
                        .WithMany()
                        .HasForeignKey("ResourceId")
                        .HasPrincipalKey(r => r.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    left => left
                        .HasOne<Dock>()
                        .WithMany()
                        .HasForeignKey("DockId")
                        .HasPrincipalKey(d => d.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    j =>
                    {
                        j.ToTable("DockResources");

                        j.Property<StringId<Dock>>("DockId")
                         .HasConversion(id => id.AsString(), s => new StringId<Dock>(s))
                         .HasColumnName("DockId")
                         .HasMaxLength(100)
                         .IsRequired();

                        j.Property<StringId<Resource>>("ResourceId")
                         .HasConversion(id => id.AsString(), s => new StringId<Resource>(s))
                         .HasColumnName("ResourceId")
                         .HasMaxLength(100)
                         .IsRequired();

                        j.HasKey("DockId", "ResourceId");
                    });
            
            var resSkipNav = builder.Metadata.FindSkipNavigation(nameof(Dock.Resources));
            if (resSkipNav != null)
            {
                resSkipNav.SetField("Resources");
                resSkipNav.SetPropertyAccessMode(PropertyAccessMode.Field);
            }

            // Dock <-> VesselType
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
