using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests;
using APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselVisits;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using CitizenId = APBA_PortManagementAPI.Backend.Domain.ValueObjects.CitizenId;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;

namespace APBA_PortManagementAPI.Backend.Bootstrap;

/// <summary>
/// Bootstrapper that inserts a sample <see cref="VesselVisit"/> for development/demo.
/// </summary>
/// <remarks>
/// Idempotent: if the visit already exists it does nothing.  
/// Assumes the dock and (optionally) other baseline data have been bootstrapped beforehand.
/// Runs under the <c>dev</c> profile.
/// </remarks>
public sealed class VesselVisitsBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    /// <inheritdoc />
    public string Name => "v1.05_VesselVisitsBootstrap";

    /// <inheritdoc />
    public string Profile => "dev";

    /// <inheritdoc cref="SourceArray" />
    private static readonly string[] SourceArray = ["Dock-FDR-1", "Dock-PMX-1"];

    /// <summary>
    /// Creates a demo vessel visit ("Visit-001") assigned to "Dock001", with one cargo manifest
    /// and a minimal crew (captain + 1 member). Cargo type is set to a non-dangerous value so
    /// security officers are not required by domain rules.
    /// </summary>
    private sealed record VisitSpec(
        string VisitId,
        string DockId,
        DateTime EtaUtc,
        DateTime EtdUtc,
        CrewInformation Crew,
        List<CargoManifest> Manifests,
        Imo VesselImo,
        string RepresentativeId
    );

    // Global pool of possible security officer names
    private static readonly Name[] SecurityOfficerPool =
    [
        new("Officer", "Guardian"),
        new("Sentry", "Bravo"),
        new("Alice", "Marin"),
        new("Bruno", "Delta"),
        new("Carla", "Echo"),
        new("Diana", "Foxtrot"),
        new("Eduardo", "Golf"),
        new("Filipa", "Hotel"),
        new("Goncalo", "India"),
        new("Helena", "Juliet")
    ];

    // Helper to generate a unique string key for each officer
    private static string Key(Name n) => $"{n.FirstName} {n.LastName}";

    /// <summary>
    /// Creates 3 demo visits:
    /// - Feeder call with general cargo
    /// - Panamax call with reefer cargo
    /// - Panamax call with dangerous cargo (requires security officers)
    /// </summary>
    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        var assignedOfficerKeys = new HashSet<string>(StringComparer.Ordinal);
        var rng = Random.Shared;
        assignedOfficerKeys.Clear();

        var dockIds = SourceArray.Select(id => new StringId<Dock>(id))
            .ToList();

        var docks = await db.Docks
            .Where(d => dockIds.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id.AsString(), d => d, StringComparer.Ordinal, ct);

        if (docks.Count == 0) return;

        var knownImos = await db.Vessels.Select(v => v.Id).ToListAsync(ct);

        var now = DateTime.UtcNow;

        var specs = new List<VisitSpec>
        {
            // Feeder Alpha (9876543)
            new(
                VisitId: "Visit-FDR-001",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(0),
                EtdUtc: now.AddHours(63),
                Crew: Crew("Arnaldo", ("314897456", "Joao", "Maria", "Portugues")),
                Manifests:
                [
                    Manifest("M-FDR-001", "General beverages", CargoType.General,
                        ("MSCU1234566", "Coca Cola", 10, 20, 30),
                        ("MAEU7654320", "Mineral Water", 11, 22, 31))
                ],
                VesselImo: Imo(9876543),
                RepresentativeId: "900000001"
            ),

            // MSC Horizon (7654329)
            new(
                VisitId: "Visit-PMX-REEFER-001",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(23),
                EtdUtc: now.AddHours(50),
                Crew: Crew("Beatriz", ("298001337", "Luis", "Faro", "Portugues"),
                    ("298001338", "Sara", "Dias", "Portugues")),
                Manifests:
                [
                    Manifest("M-PMX-REF-001", "Frozen seafood (reefer)", CargoType.Reefer,
                        ("TGHU0001112", "Shrimp", 15, 25, 35),
                        ("TGHU0001128", "Tuna", 16, 26, 36))
                ],
                VesselImo: Imo(7654329),
                RepresentativeId: "900000002"
            ),

            // Ever Glory (1234567)
            new(
                VisitId: "Visit-ULCV-001",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(40),
                EtdUtc: now.AddHours(60),
                Crew: Crew("Carla", ("200000111", "Miguel", "Santos", "Portugues"),
                    ("200000112", "Ana", "Neves", "Portugues")),
                Manifests:
                [
                    Manifest("M-ULCV-001", "Asia-Europe trunk", CargoType.General,
                        ("CMAU1111111", "Electronics", 20, 40, 60),
                        ("CMAU1111111", "Textiles", 21, 41, 61))
                ],
                VesselImo: Imo(1234567),
                RepresentativeId: "900000006"
            ),

            // Ever Pride (1122336)
            new(
                VisitId: "Visit-ULCV-002",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(52),
                EtdUtc: now.AddHours(80),
                Crew: Crew("Rui", ("210000001", "Tiago", "Costa", "Portugues")),
                Manifests:
                [
                    Manifest("M-ULCV-002", "Automotive parts", CargoType.General,
                        ("TRIU2222226", "Engine blocks", 14, 24, 34))
                ],
                VesselImo: Imo(4455667),
                RepresentativeId: "900000007"
            ),

            // ➊ PMX com carga perigosa
            new(
                VisitId: "Visit-PMX-DANG-001",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(8),
                EtdUtc: now.AddHours(40),
                Crew: Crew("Carlos", ("200000001", "Igor", "Silva", "Brasileiro")),
                Manifests:
                [
                    Manifest("M-PMX-DNG-001", "IMDG class flammables", CargoType.Dangerous,
                        ("TRIU2222226", "Class 3 liquids", 20, 30, 40))
                ],
                VesselImo: Imo(6677881),
                RepresentativeId: "900000003"
            ),

            // ➋ Feeder unloading-only
            new(
                VisitId: "Visit-FDR-003",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(27),
                EtdUtc: now.AddHours(40),
                Crew: Crew("Miguel", ("500000001", "Paulo", "Ferreira", "Brasileiro")),
                Manifests:
                [
                    Manifest("M-FDR-003", "Chemicals", CargoType.Dangerous,
                        ("TRIU2222231", "Chlorine", 18, 28, 38))
                ],
                VesselImo: Imo(1122336),
                RepresentativeId: "900000005"
            ),

            // MSC Aurora (2233443)
            new(
                VisitId: "Visit-PMX-002",
                DockId: "Dock-PPX-1",
                EtaUtc: now.AddHours(61),
                EtdUtc: now.AddHours(90),
                Crew: Crew("Carlos", ("200000001", "Igor", "Silva", "Brasileiro")),
                Manifests:
                [
                    Manifest("M-PMX-002", "IMDG liquids", CargoType.Dangerous,
                        ("FIRE0000004", "Class 3 liquids", 20, 30, 40))
                ],
                VesselImo: Imo(2233443),
                RepresentativeId: "900000003"
            ),

            // Feeder Beta (3344550)
            new(
                VisitId: "Visit-FDR-002",
                DockId: "Dock-PPX-1",
                EtaUtc: now.AddHours(36),
                EtdUtc: now.AddHours(70),
                Crew: Crew("Nuno", ("400000001", "Jose", "Alves", "Portugues")),
                Manifests:
                [
                    Manifest("M-FDR-002", "Empty containers", CargoType.General)
                ],
                VesselImo: Imo(3344550),
                RepresentativeId: "900000004"
            ),

            // Ever Summit (5566774)
            new(
                VisitId: "Visit-ULCV-003",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(74),
                EtdUtc: now.AddHours(100),
                Crew: Crew("Miguel", ("500000001", "Paulo", "Ferreira", "Brasileiro")),
                Manifests:
                [
                    Manifest("M-ULCV-003", "Chemicals", CargoType.Dangerous,
                        ("MSCU1234566", "Chlorine", 18, 28, 38))
                ],
                VesselImo: Imo(5566774),
                RepresentativeId: "900000005"
            ),

            // VK
            new(
                VisitId: "Visit-VK",
                DockId: "Dock-PPX-1",
                EtaUtc: now.AddHours(81),
                EtdUtc: now.AddHours(110),
                Crew: Crew("Helena", ("101010101", "Rita", "Lopes", "Portugues")),
                Manifests:
                [
                    Manifest("M-VK", "General cargo K", CargoType.General)
                ],
                VesselImo: Imo(2345686),
                RepresentativeId: "900000010"
            ),

            /*
            // VL
            new(
                VisitId: "Visit-VL",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(90),
                EtdUtc: now.AddHours(140),
                Crew: Crew("Alice", ("111213141", "Sara", "Dias", "Portugues")),
                Manifests:
                [
                    Manifest("M-VL", "General cargo L", CargoType.General)
                ],
                VesselImo: Imo(5678905),
                RepresentativeId: "900000011"
            ),

            // VM
            new(
                VisitId: "Visit-VM",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(112),
                EtdUtc: now.AddHours(140),
                Crew: Crew("Bruno", ("121314151", "Tiago", "Moura", "Portugues")),
                Manifests:
                [
                    Manifest("M-VM", "General cargo M", CargoType.General)
                ],
                VesselImo: Imo(4567898),
                RepresentativeId: "900000012"
            ),
            */
        };

        foreach (var s in specs)
        {
            var crew = s.Crew;

            // If this visit contains dangerous cargo, assign random security officers
            if (s.Manifests.Any(m => m.IsDangerousOrHazardous()))
            {
                // Start with existing officers (if any were pre-defined)
                var officers = crew.SecurityOfficers.ToList();

                // Decide the total number of officers to have (1 to 3, depending on randomness)
                var targetTotal = Math.Clamp(officers.Count + rng.Next(1, 4), 1, 4);

                // Select unused officers from the pool (those not already assigned to another visit)
                var candidates = SecurityOfficerPool
                    .Where(o => !assignedOfficerKeys.Contains(Key(o)))
                    .OrderBy(_ => rng.Next()) // random ordering
                    .Take(Math.Max(0, targetTotal - officers.Count))
                    .ToList();

                // Fallback: if not enough unused officers remain, allow reuse
                if (candidates.Count < targetTotal - officers.Count)
                {
                    var stillMissing = (targetTotal - officers.Count) - candidates.Count;
                    var fallback = SecurityOfficerPool
                        .OrderBy(_ => rng.Next())
                        .Take(stillMissing)
                        .ToList();
                    candidates.AddRange(fallback);
                }

                // Add selected officers
                officers.AddRange(candidates);

                // Mark selected officers as used
                foreach (var o in candidates)
                    assignedOfficerKeys.Add(Key(o));

                // Rebuild the CrewInformation with updated officers
                crew = CrewInformation.Create(
                    captainName: crew.CaptainName,
                    crewMembersNumber: crew.CrewMembers.Count,
                    crewMembers: crew.CrewMembers.ToList(),
                    securityOfficers: officers
                );
            }

            if (s.EtdUtc <= s.EtaUtc) continue;

            var visit = new VesselVisit(
                id: new StringId<VesselVisit>(s.VisitId),
                eta: s.EtaUtc,
                etd: s.EtdUtc,
                assignedDock: new StringId<Dock>(s.DockId),
                representative: new CitizenId(s.RepresentativeId),
                vesselId: s.VesselImo,
                crewInfo: crew,
                cargoManifests: s.Manifests
            );

            switch (s.VisitId)
            {
                case "Visit-FDR-001":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(16),
                        loading: TimeSpan.FromHours(10)
                    );
                    break;

                case "Visit-PMX-REEFER-001":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(7),
                        loading: TimeSpan.FromHours(9)
                    );
                    break;

                case "Visit-PMX-DANG-001":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(12),
                        loading: TimeSpan.FromHours(5)
                    );
                    break;

                case "Visit-FDR-003":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(8),
                        loading: TimeSpan.FromHours(0)
                    );
                    break;

                case "Visit-FDR-002":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(0),
                        loading: TimeSpan.FromHours(12)
                    );
                    break;

                case "Visit-ULCV-001":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(6),
                        loading: TimeSpan.FromHours(8)
                    );
                    break;

                case "Visit-ULCV-002":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(10),
                        loading: TimeSpan.FromHours(9)
                    );
                    break;

                case "Visit-PMX-002":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(8),
                        loading: TimeSpan.FromHours(13)
                    );
                    break;

                case "Visit-ULCV-003":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(7),
                        loading: TimeSpan.FromHours(7)
                    );
                    break;
                
                case "Visit-VK":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(8),
                        loading: TimeSpan.FromHours(6)
                    );
                    break;

                case "Visit-VL":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(18),
                        loading: TimeSpan.FromHours(22)
                    );
                    break;

                case "Visit-VM":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(7),
                        loading: TimeSpan.FromHours(8)
                    );
                    break;

                case "Visit-VN":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(12),
                        loading: TimeSpan.FromHours(13)
                    );
                    break;
            }

            db.VesselVisits.Add(visit);
            visit.Submit();
            visit.Approve(visit.AssignedDock);
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
        return;

        Imo Imo(int n) => knownImos.FirstOrDefault(i => i.Number == n) ?? new Imo(n);

        static CargoManifest Manifest(string id, string desc, CargoType type,
            params (string cid, string? cdesc, int row, int bay, int tier)[] containers)
        {
            var man = new CargoManifest(new StringId<CargoManifest>(id), desc, type);

            if (!(containers.Length > 0)) return man;
            var list = containers
                .GroupBy(c => c.cid, StringComparer.Ordinal)
                .Select(g => g.First())
                .Select(c => Container.Create(
                    containerId: c.cid,
                    description: c.cdesc,
                    space: new ContainerSpaceStruct(c.row, c.bay, c.tier)))
                .ToList();

            man.ReplaceContainers(list);

            return man;
        }

        static CrewInformation Crew(string captain, params (string citizen, string fn, string ln, string nat)[] members)
            => CrewInformation.Create(
                captainName: captain,
                crewMembersNumber: members.Length,
                crewMembers: members.Select(m =>
                    new CrewMember(new CitizenId(m.citizen), new Name(m.fn, m.ln), m.nat)).ToList(),
                securityOfficers: []
            );
    }
}