using APBA_PortManagementAPI.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.ValueObjects;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace APBA_PortManagementAPI.Infrastructure.OperationalStaffs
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

            // -------- Owned Value Object: Name --------
            // Gravamos o VO Name numa coluna única "Name" (string) para poder pesquisar via EF.Property<string>(..., "Name")
            builder.OwnsOne(s => s.Name, n =>
            {
                // sombra interna "Name" para 1 coluna
                n.Property<Name>("Name")
                 .HasColumnName("Name")
                 .HasMaxLength(200)
                 .IsRequired()
                 .HasConversion(
                     name  => name.ToString(), // Name -> "First Last" (ToString já capitaliza)
                     value => new Name(value)  // string -> Name
                 );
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