using APBA_PortManagementAPI.Domain.AuditLogg;
using APBA_PortManagementAPI.Domain.VesselVisits;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Infrastructure.AuditLogg
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="AuditLog"/> entity.
    /// Defines how audit log data is mapped to the database.
    /// </summary>
    internal class AuditLogEntityTypeConfiguration : IEntityTypeConfiguration<AuditLog>
    {
        /// <summary>
        /// Configures the <see cref="AuditLog"/> entity, including primary key and column mappings.
        /// </summary>
        /// <param name="builder">
        /// The <see cref="EntityTypeBuilder{TEntity}"/> used to configure the audit log entity.
        /// </param>
        public void Configure(EntityTypeBuilder<AuditLog> builder)
        {
            // ---------------- Table Mapping ----------------
            builder.ToTable("AuditLogs");

            // ---------------- Primary Key ----------------
            builder.HasKey(a => a.Id);

            builder.Property(a => a.Id)
                .ValueGeneratedOnAdd();

            // ---------------- Basic Properties ---------------
            builder.Property(a => a.VisitId)
                .IsRequired()
                .HasMaxLength(200);
            
            builder.Property(a => a.OfficerId)
                .IsRequired()
                .HasMaxLength(200);

            builder.Property(a => a.Decision)
                .IsRequired()
                .HasMaxLength(50);

            builder.Property(a => a.Timestamp)
                .IsRequired();

            // ---------------- Indexes ----------------
            builder.HasIndex(a => a.VisitId)
                .HasDatabaseName("IX_AuditLogs_VisitId");

            builder.HasIndex(a => a.OfficerId)
                .HasDatabaseName("IX_AuditLogs_OfficerId");
        }
    }
}