using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.OperationalStaffs;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Email = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Email;
using MecanographicNumber = APBA_PortManagementAPI.Backend.Domain.OperationalStaffs.MecanographicNumber;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;
using PhoneNumber = APBA_PortManagementAPI.Backend.Domain.ValueObjects.PhoneNumber;

namespace APBA_PortManagementAPI.Backend.Bootstrap
{

    /// <summary>
    /// Bootstrapper que cria um conjunto base de colaboradores operacionais (US 2.2.11)
    /// para ambientes de desenvolvimento/demonstração.
    /// </summary>
    /// <remarks>
    /// Idempotente: se o staff já existir pelo MecanographicNumber, não duplica.
    /// Faz a associação de qualifications **apenas** se existirem na BD.
    /// Perfil: <c>dev</c>.
    /// </remarks>
    public sealed class OperationalStaffBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
    {
        public string Name => "v1.08_OperationalStaffBootstrap";
        public string Profile => "dev";

        public async Task BootstrapAsync(CancellationToken ct = default)
        {
            // --- Preload Qualifications by ID (codes seeded by QualificationBootstrap) ---
            // e.g., "Q-STS-OP", "Q-RTG-OP", "Q-TRK-DRV", ...
            var wantedQualificationIds = new[]
            {
                "Q-STS-OP", "Q-RTG-OP", "Q-TRK-DRV", "Q-TUG-MST", "Q-SLG-RIG", "Q-FST-AID1", "Q-IMDG", "Q-REACH-OP"
            };

            var wantedIds = wantedQualificationIds
                .Select(s => new StringId<Qualification>(s))
                .ToArray();

            var qualifications = await db.Qualifications
                .Where(q => wantedIds.Contains(q.Id))     // <-- traduz para SQL IN (...) por causa do ValueConverter
                .ToDictionaryAsync(q => q.Id.EntityID, q => q, ct);

            // --- Helper builders consistent with domain rules ---
            static Shift WeeklyShift(DayOfWeek dow, int startHourUtc, int endHourUtc, int weeks = 6)
            {
                // Calculate next occurrence of the target weekday
                var baseDate = DateTime.UtcNow.Date.AddDays(1);
                var target = baseDate.AddDays(((int)dow - (int)baseDate.DayOfWeek + 7) % 7);

                var start = target.AddHours(startHourUtc);

                // Handle overnight shifts (end hour <= start hour)
                var end = endHourUtc <= startHourUtc
                    ? target.AddDays(1).AddHours(endHourUtc)
                    : target.AddHours(endHourUtc);

                var until = end.AddDays(7 * weeks);
                return new Shift(start, end, Recurrence.Weekly, until);
            }

            static Shift OneOffShiftTomorrow(int startHourUtc, int endHourUtc)
            {
                var start = DateTime.UtcNow.Date.AddDays(1).AddHours(startHourUtc);
                var end = DateTime.UtcNow.Date.AddDays(1).AddHours(endHourUtc);
                return new Shift(start, end, Recurrence.None, null);
            }

            static UnavailabilityWindow MaintWindowTomorrow(string reason, int startHourUtc, int endHourUtc)
            {
                var s = DateTime.UtcNow.Date.AddDays(1).AddHours(startHourUtc);
                var e = DateTime.UtcNow.Date.AddDays(1).AddHours(endHourUtc);
                return new UnavailabilityWindow(s, e, reason, UnavailabilityKind.Maintenance);
            }

            // --- Seed specs---
            var specs = new[]
            {
                new
                {
                    Id = "0000000001",
                    Name = new Name("Ana", "Pereira"),
                    Email = Email.Create("ana.pereira@example.com"),
                    Phone = PhoneNumber.Create("+351912345678"),
                    Active = true,
                    Availability = AvailabilityType.Active,
                    Quals = new[] { "Q-STS-OP", "Q-RTG-OP", "Q-SLG-RIG", "Q-FST-AID1", "Q-TRK-DRV" },
                    Shifts = new[] { WeeklyShift(DayOfWeek.Monday, 6, 14) },
                    Window = (UnavailabilityWindow?)null
                },
                new
                {
                    Id = "0000000002",
                    Name = new Name("Bruno", "Silva"),
                    Email = Email.Create("bruno.silva@example.com"),
                    Phone = PhoneNumber.Create("+351913333333"),
                    Active = true,
                    Availability = AvailabilityType.Unavailable, // optional window allowed
                    Quals = new[] { "Q-STS-OP" },
                    Shifts = new[] { WeeklyShift(DayOfWeek.Tuesday, 14, 22) },
                    Window = (UnavailabilityWindow?)null

                },
                new
                {
                    Id = "0000000003",
                    Name = new Name("Carla", "Rocha"),
                    Email = Email.Create("carla.rocha@example.com"),
                    Phone = PhoneNumber.Create("+351914444444"),
                    Active = true,
                    Availability = AvailabilityType.OutOfService, // requires a window
                    Quals = new[] { "Q-STS-OP", "Q-REACH-OP", "Q-FST-AID1"},
                    Shifts = Array.Empty<Shift>(),
                    Window = (UnavailabilityWindow?)MaintWindowTomorrow("Safety training & recertification", 8, 12)
                },
                new
                {
                    Id = "0000000004",
                    Name = new Name("Diogo", "Mendes"),
                    Email = Email.Create("diogo.mendes@example.com"),
                    Phone = PhoneNumber.Create("+351915555555"),
                    Active = true,
                    Availability = AvailabilityType.Active,
                    Quals = new[] { "Q-TRK-DRV", "Q-STS-OP", "Q-RTG-OP", "Q-REACH-OP", "Q-FST-AID1", "Q-TRK-DRV" },
                    Shifts = new[] { OneOffShiftTomorrow(7, 15) },
                    Window = (UnavailabilityWindow?)null
                },
                new
                {
                    Id = "0000000005",
                    Name = new Name("Eva", "Ferreira"),
                    Email = Email.Create("eva.ferreira@example.com"),
                    Phone = PhoneNumber.Create("+351916666666"),
                    Active = false, // example: deactivated (kept for audit/history)
                    Availability = AvailabilityType.Unavailable,
                    Quals = new[] { "Q-TUG-MST", "Q-FST-AID1" },
                    Shifts = new[] { WeeklyShift(DayOfWeek.Friday, 22, 6) }, // night shift (22–06)
                    Window = (UnavailabilityWindow?)null
                }
            };

            // --- Load existing IDs for idempotency ---
            var existingIds = await db.OperationalStaffs
                .AsNoTracking()
                .Select(s => s.Id.AsString())
                .ToListAsync(ct);
            var existingSet = existingIds.ToHashSet(StringComparer.Ordinal);

            var toInsert = new List<OperationalStaff>();

            foreach (var s in specs)
            {
                var mech = new MecanographicNumber(s.Id);

                if (existingSet.Contains(s.Id))
                {
                    Console.WriteLine($"[OperationalStaffBootstrap] Skip (exists): {s.Id} - {s.Name}");
                    continue;
                }

                // Create domain entity
                var staff = new OperationalStaff(
                    id: mech,
                    name: s.Name,
                    phone: s.Phone,
                    email: s.Email,
                    active: s.Active,
                    availability: s.Availability
                );

                // Availability windows according to rules
                if (s.Availability == AvailabilityType.OutOfService)
                {

                    if (s.Window is null)
                    {
                        Console.WriteLine(
                            $"[OperationalStaffBootstrap] WARN: OutOfService sem janela para {s.Id}; a criar uma default.");
                        var fallback = MaintWindowTomorrow("Planned downtime", 6, 12);
                        staff.UpdateAvailability(AvailabilityType.OutOfService, fallback);
                    }
                    else
                    {
                        staff.UpdateAvailability(AvailabilityType.OutOfService, s.Window);
                    }
                }
                else if (s.Availability == AvailabilityType.Unavailable && s.Window is not null)
                {
                    staff.UpdateAvailability(AvailabilityType.Unavailable, s.Window);
                }

                // Shifts
                foreach (var sh in s.Shifts)
                {
                    try
                    {
                        staff.AddShift(sh);
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"[OperationalStaffBootstrap] Skip shift for {s.Id}: {ex.Message}");
                    }
                }

                // Qualifications (associate only if they exist)
                foreach (var qid in s.Quals)
                {
                    if (qualifications.TryGetValue(qid, out var q))
                    {
                        try
                        {
                            staff.AddQualification(q);
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine(
                                $"[OperationalStaffBootstrap] Skip qualification {qid} for {s.Id}: {ex.Message}");
                        }
                    }
                    else
                    {
                        Console.WriteLine(
                            $"[OperationalStaffBootstrap] WARN: Qualification '{qid}' não existe; não atribuída a {s.Id}.");
                    }
                }

                toInsert.Add(staff);
                Console.WriteLine($"[OperationalStaffBootstrap] Will insert: {s.Id} - {s.Name} ({s.Availability})");
            }

            if (toInsert.Count > 0)
            {
                await db.OperationalStaffs.AddRangeAsync(toInsert, ct);
                await db.SaveChangesAsync(ct);
                Console.WriteLine($"[OperationalStaffBootstrap] Inserted {toInsert.Count} staff members.");
            }
            else
            {
                Console.WriteLine("[OperationalStaffBootstrap] No staff to insert.");
            }
            
        }
        
    }
}