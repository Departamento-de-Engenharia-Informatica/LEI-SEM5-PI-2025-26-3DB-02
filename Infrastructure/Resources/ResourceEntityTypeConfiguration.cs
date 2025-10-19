using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using APBA_PortManagementAPI.Domain.ValueObjects; 
using APBA_PortManagementAPI.Domain.Enums;        

namespace APBA_PortManagementAPI.Infrastructure.Resources
{
    /// <summary>
    /// EF Core configuration for <see cref="Resource"/>.
    /// Maps strong-typed ID, enums as strings, and owned value objects.
    /// </summary>
    internal class ResourceEntityTypeConfiguration : IEntityTypeConfiguration<Resource>
    {
        public void Configure(EntityTypeBuilder<Resource> builder)
        {
            // ---------- Primary Key (strong-typed) ----------
            builder.HasKey(r => r.Id);

            builder.Property(r => r.Id)
                   .HasConversion(
                       id => id.AsString(),
                       s  => new StringId<Resource>(s))
                   .ValueGeneratedNever();

            // ---------- Name (Value Object) ----------
            builder.Property(r => r.Name)
                   .HasConversion(n => n.AsString(),
                                  s => new Name(s))
                   .HasColumnName("Name")
                   .HasMaxLength(200)
                   .IsRequired();

            // ---------- System flag ----------
            builder.Property(r => r.Active)
                   .IsRequired();

            // ---------- Enums as strings ----------
            builder.Property(r => r.ResourceType)
                   .HasConversion<string>()              // e.g., "STS_CRANE"
                   .HasMaxLength(50)
                   .IsRequired();

            builder.Property(r => r.AvailabilityType)
                   .HasConversion<string>()              // "Active", "Unavailable", "OutOfService"
                   .HasMaxLength(30)
                   .IsRequired();

            // ---------- Owned VO: SetupTime (nullable) ----------
            builder.OwnsOne(r => r.Setup, st =>
            {
                st.Property(x => x.Minutes)
                  .HasColumnName("Setup_Minutes");

                st.Property(x => x.Description)
                  .HasColumnName("Setup_Description")
                  .HasMaxLength(250);
            });

            // ---------- Owned VO: OperationalCapacity (nullable) ----------
            builder.OwnsOne(r => r.Capacity, cap =>
            {
                cap.Property(x => x.ContainersPerHour)
                   .HasColumnName("Cap_ContainersPerHour");

                cap.Property(x => x.ContainersPerTrip)
                   .HasColumnName("Cap_ContainersPerTrip");

                cap.Property(x => x.AvgSpeedKmPerHour)
                   .HasColumnName("Cap_AvgSpeedKmPerHour");
            });

            // mark navigation as required
            builder.Navigation(x => x.Capacity).IsRequired();
            
            // ---------- Owned VO: UnavailabilityWindow (nullable) ----------
            // NOTE: VO properties are Start, End, Reason (no *Utc suffix).
            builder.OwnsOne(r => r.Unavailability, uw =>
            {
                uw.Property(x => x.Start)
                  .HasColumnName("Unavail_StartUtc");   // keep column name if you want the suffix in DB

                uw.Property(x => x.End)
                  .HasColumnName("Unavail_EndUtc");

                uw.Property(x => x.Reason)
                  .HasColumnName("Unavail_Reason")
                  .HasMaxLength(250);
            });

            // ---------- Table ----------
            builder.ToTable("Resources");

            // ---------- Helpful indexes for filtering ----------
            builder.HasIndex(r => r.ResourceType);
            builder.HasIndex(r => r.AvailabilityType);
            builder.HasIndex(r => r.Active);
        }
    }
}
