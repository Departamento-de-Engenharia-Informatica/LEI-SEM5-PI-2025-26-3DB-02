using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.VesselVisits;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;

namespace APBA_PortManagementAPI.Infrastructure.VesselVisits
{
    /// <summary>
    /// Configures how the <see cref="VesselVisit"/> aggregate is mapped to the database.
    /// </summary>
    internal class VesselVisitEntityTypeConfiguration : IEntityTypeConfiguration<VesselVisit>
    {
        /// <summary>
        /// Configure EF Core mappings for <see cref="VesselVisit"/>.
        /// </summary>
        public void Configure(EntityTypeBuilder<VesselVisit> builder)
        {
            // ---------------- Primary Key ----------------
            builder.HasKey(v => v.Id);

            builder.Property(v => v.Id)
                .HasConversion(
                    id => id.AsString(),                         // Value Object -> string
                    s  => new StringId<VesselVisit>(s))     // string -> Value Object
                .ValueGeneratedNever();

            // ---------------- Scalar properties ----------------

            // ETA / ETD (UTC)
            builder.Property<DateTime>("ETA")
                   .HasColumnName("EtaUtc")
                   .IsRequired();

            builder.Property<DateTime>("ETD")
                   .HasColumnName("EtdUtc")
                   .IsRequired();

            // Status (enum as string)
            builder.Property<Status>("Status")
                   .HasConversion<string>()
                   .HasColumnName("Status")
                   .IsRequired();

            // Optional special requirements (free text)
            builder.Property<string>("SpecialRequirements")
                   .HasMaxLength(500)
                   .IsRequired(false);

            // Optional rejection justification (free text)
            builder.Property<string>("Justification")
                   .HasMaxLength(500)
                   .IsRequired(false);

            // Optional assigned dock (nullable VO -> nullable string)
            builder.Property<StringId<Dock>?>("AssignedDock")
                   .HasConversion(
                       id => id == null ? null : id.AsString(),
                       s  => s  == null ? null : new StringId<Dock>(s))
                   .HasColumnName("AssignedDockId")
                   .IsRequired(false);

            // ---------------- Table mapping ----------------
            builder.ToTable("VesselVisits");
        }
    }
}
