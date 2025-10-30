using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Resources
{
    /// <summary>
    /// EF Core configuration for the explicit join entity between
    /// <see cref="Resource"/> and <see cref="Qualification"/>.
    /// </summary>
    /// <remarks>
    /// The many-to-many association is configured from
    /// <c>ResourceEntityTypeConfiguration</c> using
    /// <c>UsingEntity&lt;ResourceQualification&gt;</c>. This configuration
    /// sets the table name, composite key, value conversions for strongly-typed
    /// IDs, foreign keys, and indexes.
    /// </remarks>
    public sealed class ResourceQualificationEntityTypeConfiguration
        : IEntityTypeConfiguration<ResourceQualification>
    {
        public void Configure(EntityTypeBuilder<ResourceQualification> builder)
        {
            // Table
            builder.ToTable("ResourceQualifications");

            // Composite primary key
            builder.HasKey(x => new { x.ResourceId, x.QualificationId });

            // Strongly-typed ID (StringId<T>) conversions
            builder.Property(x => x.ResourceId)
                   .HasConversion(id => id.AsString(), s => new StringId<Resource>(s))
                   .HasColumnName("ResourceId")
                   .HasMaxLength(100)
                   .IsRequired();

            builder.Property(x => x.QualificationId)
                   .HasConversion(id => id.AsString(), s => new StringId<Qualification>(s))
                   .HasColumnName("QualificationId")
                   .HasMaxLength(100)
                   .IsRequired();

            // FK → Resource (collection lives on Resource.Qualifications)
            builder.HasOne(x => x.Resource)
                   .WithMany()
                   .HasForeignKey(x => x.ResourceId)
                   .OnDelete(DeleteBehavior.Cascade);

            // FK → Qualification
            builder.HasOne(x => x.Qualification)
                   .WithMany()
                   .HasForeignKey(x => x.QualificationId)
                   .OnDelete(DeleteBehavior.Cascade);

            // Supporting index
            builder.HasIndex(x => x.QualificationId);
        }
    }
}
