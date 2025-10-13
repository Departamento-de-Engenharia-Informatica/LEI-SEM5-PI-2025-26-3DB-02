using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace APBA_PortManagementAPI.Infrastructure.Docks
{
    /// <summary>
    /// Configures how the <see cref="Dock"/> entity is mapped to the database using EF Core.
    /// </summary>
    internal class DockEntityTypeConfiguration : IEntityTypeConfiguration<Dock>
    {
        public void Configure(EntityTypeBuilder<Dock> builder)
        {
            // ---------------- Primary Key ----------------
            builder.HasKey(d => d.Id);

            builder.Property(d => d.Id)
                   .HasConversion(
                       id => id.AsString(),
                       s => new StringId<Dock>(s))
                   .ValueGeneratedNever();

            // ---------------- Basic Properties ----------------
            builder.Property(d => d.LengthM).IsRequired();
            builder.Property(d => d.DepthM).IsRequired();
            builder.Property(d => d.MaxDraftM).IsRequired();

            builder.Property(d => d.Availability)
                   .HasConversion<string>()
                   .IsRequired();
            
            // ---------------- Value Object: Name ----------------
            builder.OwnsOne(d => d.Name, n =>
            {
                n.Property<Name>("Name") // shadow property column named "Name"
                    .HasColumnName("Name")
                    .HasMaxLength(200)
                    .IsRequired()
                    .HasConversion(
                        name => name.ToString(),  // Name -> string
                        value => new Name(value)  // string -> Name
                    );
            });




            
            // ---------------- Owned Value Object: Location ----------------
            builder.OwnsOne(d => d.Location, loc =>
            {
                loc.Property(l => l.TerminalName)
                   .HasColumnName("Terminal")
                   .HasMaxLength(100)
                   .IsRequired();

                loc.Property(l => l.BerthCode)
                   .HasColumnName("Berth")
                   .HasMaxLength(100)
                   .IsRequired();
            });

            // ---------------- Owned Value Object: UnavailabilityWindow ----------------
            builder.OwnsOne(d => d.UnavailabilityWindow, uw =>
            {
                uw.Property(u => u.Start).HasColumnName("Unavail_StartUtc");
                uw.Property(u => u.End).HasColumnName("Unavail_EndUtc");
                uw.Property(u => u.Reason)
                  .HasColumnName("Unavail_Reason")
                  .HasMaxLength(250);
                uw.Property(u => u.Kind)
                  .HasConversion<string>()
                  .HasColumnName("Unavail_Kind");
            });

            // ---------------- Table Mapping ----------------
            builder.ToTable("Docks");

            // ---------------- Resources Collection ----------------
            builder.OwnsMany(d => d._resources, r =>
            {
                r.ToTable("DockResources");
                r.WithOwner().HasForeignKey("DockId");
                r.Property(x => x.Type).HasMaxLength(50).IsRequired();
                r.Property(x => x.Quantity).IsRequired();
                r.HasKey("Id"); // EF Core will track each resource by Id
            });

            // ---------------- Allowed Vessel Types Many-to-Many ----------------
            builder.HasMany(typeof(VesselType), "_allowedVesselTypes") // public field, use string name
                .WithMany()
                .UsingEntity(
                    "DockAllowedVesselTypes",  // join table name
                    join => join.HasOne(typeof(VesselType))
                        .WithMany()
                        .HasForeignKey("VesselTypeId")
                        .OnDelete(DeleteBehavior.Cascade),
                    join => join.HasOne(typeof(Dock))
                        .WithMany()
                        .HasForeignKey("DockId")
                        .OnDelete(DeleteBehavior.Cascade)
                );

        }
    }
}
