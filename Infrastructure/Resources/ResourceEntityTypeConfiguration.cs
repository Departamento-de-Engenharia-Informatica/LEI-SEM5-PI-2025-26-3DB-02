using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Infrastructure.Resources
{
    /// <summary>
    /// EF Core configuration for <see cref="Resource"/>.
    /// </summary>
    internal class ResourceEntityTypeConfiguration : IEntityTypeConfiguration<Resource>
    {
        public void Configure(EntityTypeBuilder<Resource> builder)
        {
            // Primary key (strong-typed)
            builder.HasKey(r => r.Id);

            builder.Property(r => r.Id)
                .HasConversion(
                    id => id.AsString(),             // to DB
                    s  => new StringId<Resource>(s)) // from DB
                .ValueGeneratedNever();

            builder.Property(r => r.Type)
                .HasMaxLength(50)
                .IsRequired();

            builder.Property(r => r.Quantity)
                .IsRequired();

            builder.ToTable("Resources");

            builder.HasIndex(r => r.Type);
        }
    }
}