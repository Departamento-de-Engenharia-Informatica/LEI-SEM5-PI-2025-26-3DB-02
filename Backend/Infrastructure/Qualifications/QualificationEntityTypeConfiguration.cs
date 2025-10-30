using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Qualifications
{

    /// <summary>
    /// Configures how the <see cref="Qualification"/> aggregate is mapped to the database using EF Core.
    /// </summary>
    public class QualificationEntityTypeConfiguration : IEntityTypeConfiguration<Qualification>
    {
        public void Configure(EntityTypeBuilder<Qualification> builder)
        {
            // ---------------- Primary Key ----------------
            builder.HasKey(q => q.Id);

            builder.Property(q => q.Id)
                .HasConversion(
                    id => id.AsString(), // StringId<Qualification> -> string
                    s => new StringId<Qualification>(s)) // string -> StringId<Qualification>
                .ValueGeneratedNever();

            // ---------------- Basic Properties ----------------
            builder.Property(q => q.Description)
                .IsRequired()
                .HasMaxLength(200);

            // Optional: index to speed up search/filter by description (non-unique).
            builder.HasIndex(q => q.Description)
                .HasDatabaseName("IX_Qualifications_Description");

            // ---------------- Table Mapping ----------------
            builder.ToTable("Qualifications");
        }
    }

}