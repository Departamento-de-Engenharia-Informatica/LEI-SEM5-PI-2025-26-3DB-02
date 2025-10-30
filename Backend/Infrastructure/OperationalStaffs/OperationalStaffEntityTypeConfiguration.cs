using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Backend.Infrastructure.OperationalStaffs
{
    /// <summary>
    /// EF Core mapping for the <see cref="OperationalStaff"/> aggregate.
    /// </summary>
    internal sealed class OperationalStaffEntityTypeConfiguration : IEntityTypeConfiguration<OperationalStaff>
    {
        public void Configure(EntityTypeBuilder<OperationalStaff> builder)
        {
            // -------- Primary Key (MecanographicNumber) --------
            builder.HasKey(s => s.Id);

            builder.Property(s => s.Id)
                   .HasConversion(
                       id => id.AsString(),               // MecanographicNumber -> string
                       s  => new MecanographicNumber(s))   // string -> MecanographicNumber
                   .ValueGeneratedNever();

            // -------- Scalar props --------
            builder.Property(s => s.Active)
                   .IsRequired();

            builder.Property(s => s.Availability)
                   .HasConversion<string>() // store enum as string
                   .IsRequired();

            // -------- Owned Value Object: Name (2 colunas) --------
            builder.OwnsOne(s => s.Name, n =>
            {
                n.Property(p => p.FirstName)
                    .HasColumnName("FirstName")
                    .HasMaxLength(100)
                    .IsRequired();

                n.Property(p => p.LastName)
                    .HasColumnName("LastName")
                    .HasMaxLength(100)
                    .IsRequired();

                // opcional: índice para pesquisa
                n.HasIndex(p => new { p.FirstName, p.LastName });
            });

            // -------- Owned Value Object: Email --------
            builder.OwnsOne(s => s.Email, e =>
            {
                e.Property(x => x.Address)
                 .HasColumnName("Email")
                 .HasMaxLength(200)
                 .IsRequired();
            });

            // -------- Owned Value Object: PhoneNumber --------
            builder.OwnsOne(s => s.PhoneNumber, p =>
            {
                p.Property(x =>  x.Number)
                 .HasColumnName("PhoneNumber")
                 .HasMaxLength(32)
                 .IsRequired();
            });

            // -------- Owned Collection: Shifts (VO) --------
            builder.OwnsMany(s => s.Shifts, sh =>
            {
                sh.ToTable("OperationalStaffShifts");

                sh.WithOwner().HasForeignKey("StaffId");

                // Chave técnica para as linhas da coleção
                sh.HasKey("Id");
                sh.Property<int>("Id").ValueGeneratedOnAdd();

                // Colunas de Shift
                sh.Property(x => x.ShiftStart)
                  .HasColumnName("StartUtc")
                  .IsRequired();

                sh.Property(x => x.ShiftEnd)
                  .HasColumnName("EndUtc")
                  .IsRequired();

                sh.Property(x => x.Until)
                  .HasColumnName("UntilUtc");

                sh.Property(x => x.Recurrence)
                  .HasConversion<string>()
                  .HasColumnName("Recurrence")
                  .IsRequired();
            });

            // -------- Owned Collection: UnavailabilityWindows (VO) --------
            builder.OwnsMany(s => s.UnavailabilityWindows, uw =>
            {
                uw.ToTable("OperationalStaffUnavailability");

                uw.WithOwner().HasForeignKey("StaffId");

                uw.HasKey("Id");
                uw.Property<int>("Id").ValueGeneratedOnAdd();

                uw.Property(x => x.Start)
                  .HasColumnName("StartUtc")
                  .IsRequired();

                uw.Property(x => x.End)
                  .HasColumnName("EndUtc")
                  .IsRequired();

                uw.Property(x => x.Reason)
                  .HasMaxLength(250)
                  .HasColumnName("Reason");

                uw.Property(x => x.Kind)
                  .HasConversion<string>()
                  .HasColumnName("Kind")
                  .IsRequired();
            });

            // Many-to-Many: Staff <-> Qualification (usar overload com 3 lambdas)
            builder
                .HasMany(s => s.Qualifications)
                .WithMany()
                .UsingEntity<Dictionary<string, object>>(
                    "OperationalStaffQualifications",
                    // FK para Qualification
                    right => right.HasOne<Qualification>()
                        .WithMany()
                        .HasForeignKey("QualificationId")
                        .OnDelete(DeleteBehavior.Restrict),
                    // FK para Staff
                    left  => left.HasOne<OperationalStaff>()
                        .WithMany()
                        .HasForeignKey("StaffId")
                        .OnDelete(DeleteBehavior.Cascade),
                    // Config extra da tabela de junção (opcional)
                    join =>
                    {
                        join.ToTable("OperationalStaffQualifications");
                        join.HasKey("StaffId", "QualificationId");
                    });

            // Tabela principal
            builder.ToTable("OperationalStaffs");
        }
    }

}