using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Infrastructure.Docks
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="Dock"/> entity.
    /// Defines how the dock and its related value objects and collections are mapped to the database.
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
            // ---------------- Primary Key ----------------
            builder.HasKey(d => d.Id);

            builder.Property(d => d.Id)
                   .HasConversion(
                       id => id.AsString(),
                       s => new StringId<Dock>(s))
                   .ValueGeneratedNever();

            // ---------------- Basic Properties ----------------
            builder.Property(d => d.LengthM)
                   .IsRequired();

            builder.Property(d => d.DepthM)
                   .IsRequired();

            builder.Property(d => d.MaxDraftM)
                   .IsRequired();

            builder.Property(d => d.Availability)
                   .HasConversion<string>()
                   .IsRequired();

            // ---------------- Value Object: Name ----------------
            builder.Property(d => d.Name)
                .HasConversion(
                    name => name.AsString(),
                    s => new Name(s))
                .HasColumnName("Name")
                .HasMaxLength(200)
                .IsRequired();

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
                uw.Property(u => u.Start)
                  .HasColumnName("Unavail_StartUtc");

                uw.Property(u => u.End)
                  .HasColumnName("Unavail_EndUtc");

                uw.Property(u => u.Reason)
                  .HasColumnName("Unavail_Reason")
                  .HasMaxLength(250);

                uw.Property(u => u.Kind)
                  .HasConversion<string>()
                  .HasColumnName("Unavail_Kind");
            });

            // ---------------- Table Mapping ----------------
            builder.ToTable("Docks");

            // ---------------- Owned Collection: Resources ----------------
            builder.OwnsMany(d => d._resources, r =>
            {
                r.ToTable("DockResources");
                r.WithOwner().HasForeignKey("DockId");
                r.Property(x => x.Type)
                 .HasMaxLength(50)
                 .IsRequired();

                r.Property(x => x.Quantity)
                 .IsRequired();

                r.HasKey("Id"); // EF Core will track each resource by ID
            });

            // ---------------- Many-to-Many: Allowed Vessel Types ----------------
            builder.HasMany(d => d._allowedVesselTypes)      
                .WithMany()                                  
                .UsingEntity<Dictionary<string, object>>(
                    "DockAllowedVesselTypes",
                    right => right
                        .HasOne<VesselType>().WithMany()
                        .HasForeignKey("VesselTypeId")
                        .HasPrincipalKey(vt => vt.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    left => left
                        .HasOne<Dock>().WithMany()
                        .HasForeignKey("DockId")
                        .HasPrincipalKey(d => d.Id)
                        .OnDelete(DeleteBehavior.Cascade),
                    j =>
                    {
                        j.ToTable("DockAllowedVesselTypes");
                        j.Property<StringId<Dock>>("DockId");
                        j.Property<Name>("VesselTypeId");

                        j.HasKey("DockId", "VesselTypeId");
                        j.Property<StringId<Dock>>("DockId").HasMaxLength(100);
                        j.Property<Name>("VesselTypeId").HasMaxLength(200);
                    });

        }
    }
}