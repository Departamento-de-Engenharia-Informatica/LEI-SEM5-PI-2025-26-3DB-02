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

    // Shared random number generator
    private static readonly Random Rng = new();

    // To ensure the same officer is not used in multiple visits (optional)
    private static HashSet<string> AssignedOfficerKeys = new(StringComparer.Ordinal);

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
        AssignedOfficerKeys.Clear();

        var dockIds = SourceArray.Select(id => new StringId<Dock>(id))
            .ToList();

        var docks = await db.Docks
            .Where(d => dockIds.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id.AsString(), d => d, StringComparer.Ordinal, ct);

        if (docks.Count == 0) return;

        var knownImos = await db.Vessels.Select(v => v.Id).ToListAsync(ct);

        var imoFeeder = knownImos.FirstOrDefault(i => i.Number == 9876543) ?? new Imo(9876543);
        var imoPanamax = knownImos.FirstOrDefault(i => i.Number == 7654329) ?? new Imo(7654329);

        var now = DateTime.UtcNow;

        var specs = new List<VisitSpec>
        {
            // 1) Feeder visit (ZEUS)
            new(
                VisitId: "Visit-FDR-001",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(6),
                EtdUtc: now.AddHours(63),
                Crew: Crew("Arnaldo", ("314897456", "Joao", "Maria", "Portugues")),
                Manifests:
                [
                    Manifest("M-FDR-001", "General beverages", CargoType.General,
                        ("MSCU1234566", "Coca Cola", 10, 20, 30),
                        ("MAEU7654320", "Mineral Water", 11, 22, 31))
                ],
                VesselImo: imoFeeder,
                RepresentativeId: "900000001"
            ),

            // 2) Panamax visit (POSEIDON)
            new(
                VisitId: "Visit-PMX-REEFER-001",
                DockId: "Dock-PMX-1",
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
                VesselImo: imoPanamax,
                RepresentativeId: "900000002"
            ),

            // 3) Panamax with dangerous cargo (MARENOSTRUM)
            new(
                VisitId: "Visit-PMX-DANG-001",
                DockId: "Dock-PMX-1",
                EtaUtc: now.AddHours(8),
                EtdUtc: now.AddHours(40),
                Crew: Crew("Carlos", ("200000001", "Igor", "Silva", "Brasileiro")),
                Manifests:
                [
                    Manifest("M-PMX-DNG-001", "IMDG class flammables", CargoType.Dangerous,
                        ("FIRE0000004", "Class 3 liquids", 20, 30, 40))
                ],
                VesselImo: imoPanamax,
                RepresentativeId: "900000003"
            ),

            // 4) Basic visit (NAUTILUS)
            new(
                VisitId: "Visit-FDR-002",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(10),
                EtdUtc: now.AddHours(30),
                Crew: Crew("Nuno", ("400000001", "Jose", "Alves", "Portugues")),
                Manifests:
                [
                    Manifest("M-FDR-002", "Empty containers", CargoType.General)
                ],
                VesselImo: imoFeeder,
                RepresentativeId: "900000004"
            ),

            // 5) Floating visit (FLOATING)
            new(
                VisitId: "Visit-FDR-003",
                DockId: "Dock-FDR-1",
                EtaUtc: now.AddHours(36),
                EtdUtc: now.AddHours(70),
                Crew: Crew("Miguel", ("500000001", "Paulo", "Ferreira", "Brasileiro")),
                Manifests:
                [
                    Manifest("M-FDR-003", "Chemicals", CargoType.Dangerous,
                        ("MSCU1234566", "Chlorine", 18, 28, 38))
                ],
                VesselImo: imoFeeder,
                RepresentativeId: "900000005"
            )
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
                var targetTotal = Math.Clamp(officers.Count + Rng.Next(1, 4), 1, 4);

                // Select unused officers from the pool (those not already assigned to another visit)
                var candidates = SecurityOfficerPool
                    .Where(o => !AssignedOfficerKeys.Contains(Key(o)))
                    .OrderBy(_ => Rng.Next()) // random ordering
                    .Take(Math.Max(0, targetTotal - officers.Count))
                    .ToList();

                // Fallback: if not enough unused officers remain, allow reuse
                if (candidates.Count < targetTotal - officers.Count)
                {
                    var stillMissing = (targetTotal - officers.Count) - candidates.Count;
                    var fallback = SecurityOfficerPool
                        .OrderBy(_ => Rng.Next())
                        .Take(stillMissing)
                        .ToList();
                    candidates.AddRange(fallback);
                }

                // Add selected officers
                officers.AddRange(candidates);

                // Mark selected officers as used
                foreach (var o in candidates)
                    AssignedOfficerKeys.Add(Key(o));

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
                        unloading: TimeSpan.FromHours(10),
                        loading: TimeSpan.FromHours(16)
                    );
                    break;
                case "Visit-PMX-REEFER-001":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(9),
                        loading: TimeSpan.FromHours(7)
                    );
                    break;
                case "Visit-PMX-DANG-001":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(5),
                        loading: TimeSpan.FromHours(12)
                    );
                    break;
                case "Visit-FDR-002":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(0),
                        loading: TimeSpan.FromHours(8)
                    );
                    break;
                case "Visit-FDR-003":
                    visit.SetPlannedHandlingTimes(
                        unloading: TimeSpan.FromHours(12),
                        loading: TimeSpan.FromHours(0)
                    );
                    break;
            }

            db.VesselVisits.Add(visit);
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
        return;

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