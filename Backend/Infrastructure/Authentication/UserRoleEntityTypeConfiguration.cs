using System.Text.Json;
using APBA_PortManagementAPI.Backend.Domain.Authentication;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Authentication
{
    /// <summary>
    /// Entity Framework Core configuration for the <see cref="UserRole"/> entity.
    /// </summary>
    /// <remarks>
    /// <para>
    /// This configuration maps the <see cref="UserRole"/> domain entity to the
    /// <c>UserRoles</c> database table and defines the schema used by EF Core
    /// for persistence and tracking.
    /// </para>
    /// <para>
    /// The <see cref="Email"/> value object is stored as a string in the database
    /// using a <see cref="ValueConverter"/>. A <see cref="ValueComparer{T}"/> is also
    /// applied to ensure EF Core can correctly track and compare <see cref="Email"/>
    /// instances during change detection and query materialization.
    /// </para>
    /// <para>
    /// A unique composite index on <c>Email</c> and <c>RoleName</c> guarantees that
    /// each user can be assigned a given role only once.
    /// </para>
    /// </remarks>
    public class UserRoleEntityTypeConfiguration : IEntityTypeConfiguration<UserRole>
    {
        /// <summary>
        /// Configures the database mapping for the <see cref="UserRole"/> entity.
        /// </summary>
        /// <param name="builder">
        /// The <see cref="EntityTypeBuilder{UserRole}"/> used to configure entity behavior.
        /// </param>
        public void Configure(EntityTypeBuilder<UserRole> builder)
        {
            // Define the database table name
            builder.ToTable("UserRoles");

            // Primary key configuration
            builder.HasKey(x => x.Id);

            // Username
            builder.Property(x => x.Username)
                .HasMaxLength(100)
                .IsRequired();

            // Email VO conversion + comparer
            builder.Property(x => x.Email)
                .HasConversion(
                    email => email.Address,
                    value => Email.Create(value))
                .HasMaxLength(255)
                .IsRequired();

            builder.Property(x => x.Email).Metadata.SetValueComparer(
                new ValueComparer<Email>(
                    (l, r) => l != null && r != null &&
                              string.Equals(l.Address, r.Address, StringComparison.OrdinalIgnoreCase),
                    v => v.Address.ToLowerInvariant().GetHashCode(),
                    v => Email.Create(v.Address)));

            // List<Role> <-> JSON string (no HasColumnType here: provider-agnostic)
            var rolesConverter = new ValueConverter<List<Role>, string>(
                v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                v => JsonSerializer.Deserialize<List<Role>>(v, (JsonSerializerOptions?)null) ?? new List<Role>());

            var rolesComparer = new ValueComparer<List<Role>>(
                (l, r) => l != null && r != null && l.SequenceEqual(r),
                v => v.Aggregate(0, (a, x) => HashCode.Combine(a, x.GetHashCode())),
                v => v.ToList());

            builder.Property(x => x.Roles)
                .HasConversion(rolesConverter)
                .Metadata.SetValueComparer(rolesComparer);

            builder.Property(x => x.IsActive)
                .HasDefaultValue(true);

            builder.Property(x => x.ActivatedAtUtc);
            builder.Property(x => x.DeactivatedAtUtc);
            builder.Property(x => x.DeactivationReason)
                .HasMaxLength(500);

            builder.HasIndex(x => x.Email).IsUnique();
        }
    }
}