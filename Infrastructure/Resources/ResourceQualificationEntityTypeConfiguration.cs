using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Infrastructure.Resources
{
    /// <summary>
    /// Explicit join entity config for Resource &lt;-&gt; Qualification.
    /// This config only sets the table, PK, converters and FKs.
    /// The association itself is wired from ResourceEntityTypeConfiguration via UsingEntity&lt;ResourceQualification&gt;.
    /// </summary>
    public sealed class ResourceQualificationEntityTypeConfiguration
        : IEntityTypeConfiguration<ResourceQualification>
    {
        public void Configure(EntityTypeBuilder<ResourceQualification> builder)
        {
            builder.ToTable("ResourceQualifications");

            // Composite PK
            builder.HasKey(x => new { x.ResourceId, x.QualificationId });

            // Strongly-typed IDs (StringId<T>) conversions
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

            // FK -> Resource (no back-collection here; the collection lives on Resource.Qualifications)
            builder.HasOne(x => x.Resource)
                   .WithMany()
                   .HasForeignKey(x => x.ResourceId)
                   .OnDelete(DeleteBehavior.Cascade);

            // FK -> Qualification (no back-collection needed)
            builder.HasOne(x => x.Qualification)
                   .WithMany()
                   .HasForeignKey(x => x.QualificationId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.HasIndex(x => x.QualificationId);
        }
    }
}
