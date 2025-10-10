using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Infrastructure.Docks
{
    /// <summary>
    /// Configures how the <see cref="Dock"/> entity is mapped to the database using EF Core.
    /// </summary>
    internal class DockEntityTypeConfiguration : IEntityTypeConfiguration<Dock>
    {
        /// <summary>
        /// Configures the database mapping for <see cref="Dock"/>.
        /// </summary>
        /// <param name="builder">The EF Core builder used to configure the entity.</param>
        public void Configure(EntityTypeBuilder<Dock> builder)
        {
            // ---------------- Primary Key ----------------
            // Map StringId<Dock> as a string column in the database
            builder.HasKey(d => d.Id);

            builder.Property(d => d.Id)
                .HasConversion(
                    id => id.AsString(),         // Value Object -> string
                    s => new StringId<Dock>(s))  // string -> Value Object
                .ValueGeneratedNever();          // IDs are not auto-generated

            // ---------------- Basic Properties ----------------
            // These are simple scalar properties
            builder.Property(d => d.LengthM).IsRequired();
            builder.Property(d => d.DepthM).IsRequired();
            builder.Property(d => d.MaxDraftM).IsRequired();

            // Store enum values (AvailabilityType) as strings in the database
            builder.Property(d => d.Availability)
                .HasConversion<string>()
                .IsRequired();

            // ---------------- Owned Value Object: Name ----------------
            builder.OwnsOne(d => d.Name, name =>
            {
                name.Property(n => n.FirstName)
                    .HasColumnName("Name_First")
                    .HasMaxLength(100)
                    .IsRequired();

                name.Property(n => n.LastName)
                    .HasColumnName("Name_Last")
                    .HasMaxLength(100)
                    .IsRequired();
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

            // ---------------- Owned Value Object (Optional): UnavailabilityWindow ----------------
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

            // ---------------- Optional Future Collections ----------------
            // Example if you later expose a list of Resources:
            /*
            builder.OwnsMany(typeof(Resource), "_resources", r =>
            {
                r.ToTable("DockResources");
                r.WithOwner().HasForeignKey("DockId");
                r.Property<string>("Type").HasMaxLength(50).IsRequired();
                r.Property<int>("Quantity").IsRequired();
            });
            */

            // Example if you later expose allowed VesselTypes as a many-to-many relationship:
            /*
            builder.HasMany(typeof(VesselType), "_allowedVesselTypes")
                   .WithMany()
                   .UsingEntity(j =>
                   {
                       j.ToTable("DockAllowedVesselTypes");
                   });
            */
        }
    }
}