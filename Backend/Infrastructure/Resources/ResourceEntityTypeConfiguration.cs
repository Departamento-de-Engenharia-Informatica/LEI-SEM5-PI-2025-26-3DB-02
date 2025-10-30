using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Resources
{
    /// <summary>
    /// EF Core configuration for the <see cref="Resource"/> aggregate.
    /// Maps scalar properties, value objects, the optional 1:N association to <see cref="Dock"/>,
    /// and the explicit M:N association to <see cref="Qualification"/> via the join entity <see cref="ResourceQualification"/>.
    /// </summary>
    internal sealed class ResourceEntityTypeConfiguration : IEntityTypeConfiguration<Resource>
    {
        public void Configure(EntityTypeBuilder<Resource> builder)
        {
            // ---------- Key ----------
            builder.HasKey(r => r.Id);
            builder.Property(r => r.Id)
                   .HasConversion(id => id.AsString(), s => new StringId<Resource>(s))
                   .ValueGeneratedNever();

            // ---------- Name (Value Object) ----------
            builder.Property(r => r.Name)
                   .HasConversion(n => n.AsString(), s => new Name(s))
                   .HasColumnName("Name")
                   .HasMaxLength(200)
                   .IsRequired();

            // ---------- Flags / Enums ----------
            builder.Property(r => r.Active).IsRequired();

            builder.Property(r => r.ResourceType)
                   .HasConversion<string>()
                   .HasMaxLength(50)
                   .IsRequired();

            builder.Property(r => r.AvailabilityType)
                   .HasConversion<string>()
                   .HasMaxLength(30)
                   .IsRequired();

            // ---------- Owned Value Objects ----------
            builder.OwnsOne(r => r.Setup, st =>
            {
                st.Property(x => x.Minutes).HasColumnName("Setup_Minutes");
                st.Property(x => x.Description).HasColumnName("Setup_Description").HasMaxLength(250);
            });

            builder.OwnsOne(r => r.Capacity, cap =>
            {
                cap.Property(x => x.ContainersPerHour).HasColumnName("Cap_ContainersPerHour").IsRequired();
                cap.Property(x => x.ContainersPerTrip).HasColumnName("Cap_ContainersPerTrip").IsRequired();
                cap.Property(x => x.AvgSpeedKmPerHour).HasColumnName("Cap_AvgSpeedKmPerHour").IsRequired();
            });

            builder.OwnsOne(r => r.Unavailability, uw =>
            {
                uw.Property(x => x.Start).HasColumnName("Unavail_StartUtc");
                uw.Property(x => x.End).HasColumnName("Unavail_EndUtc");
                uw.Property(x => x.Reason).HasColumnName("Unavail_Reason").HasMaxLength(250);
            });

            // ---------- Optional 1:N: Dock -> Resources ----------
            // Resource stores an optional FK (DockId) to the owning Dock aggregate.
            builder.Property(r => r.DockId)
                   .HasConversion(id => id!.AsString(), s => new StringId<Dock>(s))
                   .HasColumnName("DockId")
                   .HasMaxLength(100);

            builder.HasIndex(r => r.DockId);

            builder.HasOne(r => r.Dock)
                   .WithMany(d => d.Resources)
                   .HasForeignKey(r => r.DockId)
                   .OnDelete(DeleteBehavior.Restrict)
                   .HasConstraintName("FK_Resources_Docks_DockId");

            // ---------- M:N: Resource <-> Qualification (explicit join entity) ----------
            // Keep this in sync with ResourceQualificationEntityTypeConfiguration.
            builder
                .HasMany(r => r.Qualifications)
                .WithMany() // no inverse collection on Qualification
                .UsingEntity<ResourceQualification>(
                    // Join -> Qualification
                    j => j.HasOne(rq => rq.Qualification)
                          .WithMany()
                          .HasForeignKey(rq => rq.QualificationId)
                          .OnDelete(DeleteBehavior.Cascade),

                    // Join -> Resource
                    j => j.HasOne(rq => rq.Resource)
                          .WithMany()
                          .HasForeignKey(rq => rq.ResourceId)
                          .OnDelete(DeleteBehavior.Cascade),

                    // Join entity mapping
                    j =>
                    {
                        j.ToTable("ResourceQualifications");
                        j.HasKey(x => new { x.ResourceId, x.QualificationId });

                        j.Property(x => x.ResourceId)
                         .HasConversion(id => id.AsString(), s => new StringId<Resource>(s))
                         .HasColumnName("ResourceId")
                         .HasMaxLength(100)
                         .IsRequired();

                        j.Property(x => x.QualificationId)
                         .HasConversion(id => id.AsString(), s => new StringId<Qualification>(s))
                         .HasColumnName("QualificationId")
                         .HasMaxLength(100)
                         .IsRequired();

                        j.HasIndex(x => x.QualificationId);
                    });

            // ---------- Table & Common Indexes ----------
            builder.ToTable("Resources");
            builder.HasIndex(r => r.ResourceType);
            builder.HasIndex(r => r.AvailabilityType);
            builder.HasIndex(r => r.Active);
        }
    }
}
