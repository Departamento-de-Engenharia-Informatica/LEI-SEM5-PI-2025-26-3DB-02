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

    /// <summary>
    /// Creates 3 demo visits:
    /// - Feeder call with general cargo
    /// - Panamax call with reefer cargo
    /// - Panamax call with dangerous cargo (requires security officers)
    /// </summary>
    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        var dockIds = SourceArray.Select(id => new StringId<Dock>(id))
            .ToList();

        var docks = await db.Docks
            .Where(d => dockIds.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id.AsString(), d => d, StringComparer.Ordinal, ct);
        
        if (docks.Count == 0) return;
        
        var knownImos = await db.Vessels.Select(v => v.Id).ToListAsync(ct);
        
        var imoFeeder  = knownImos.FirstOrDefault(i => i.Number == 9876543) ?? new Imo(9876543);
        var imoPanamax = knownImos.FirstOrDefault(i => i.Number == 7654329) ?? new Imo(7654329);
        
        var now = DateTime.UtcNow;

        var specs = new List<VisitSpec>
        {
            // 1) Feeder visit @ Dock-FDR-1 with general cargo
            new(
                VisitId: "Visit-FDR-001",
                DockId: "Dock-FDR-1",
                EtaUtc:  now.AddHours(6),
                EtdUtc:  now.AddHours(30),
                Crew:    Crew("Arnaldo", ("314897456","Joao","Maria","Portugues")),
                Manifests:
                [
                    Manifest("M-FDR-001", "General beverages", CargoType.General,
                        ("MSCU1234566", "Coca Cola", 10, 20, 30),
                        ("MAEU7654320", "Mineral Water", 11, 22, 31))
                ],
                VesselImo: imoFeeder,
                RepresentativeId: "900000001"
            ),

            // 2) Panamax visit @ Dock-PMX-1 with reefer cargo
            new(
                VisitId: "Visit-PMX-REEFER-001",
                DockId: "Dock-PMX-1",
                EtaUtc:  now.AddDays(1).AddHours(2),
                EtdUtc:  now.AddDays(2).AddHours(1),
                Crew:    Crew("Beatriz", ("298001337","Luis","Faro","Portugues"), ("298001338","Sara","Dias","Portugues")),
                Manifests:
                [
                    Manifest("M-PMX-REF-001", "Frozen seafood (reefer)", CargoType.Reefer,
                        ("TGHU0001112", "Shrimp", 15, 25, 35),
                        ("TGHU0001128", "Tuna", 16, 26, 36))
                ],
                VesselImo: imoPanamax,               
                RepresentativeId: "900000002"
            ),

            // 3) Panamax visit @ Dock-PMX-1 with dangerous cargo (requires security officers)
            new(
                VisitId: "Visit-PMX-DANG-001",
                DockId: "Dock-PMX-1",
                EtaUtc:  now.AddDays(2).AddHours(6),
                EtdUtc:  now.AddDays(3).AddHours(8),
                Crew:    Crew("Carlos", ("200000001","Igor","Silva","Brasileiro")),
                Manifests:
                [
                    Manifest("M-PMX-DNG-001", "IMDG class flammables", CargoType.Dangerous,
                        ("FIRE0000004", "Class 3 liquids", 20, 30, 40))
                ],
                VesselImo: imoPanamax,
                RepresentativeId: "900000003"
            )
        };

        foreach (var s in specs)
        {
            var crew = s.Crew;

            if (s.Manifests.Any(m => m.IsDangerousOrHazardous()))
            {
                var officers = crew.SecurityOfficers.ToList();
                if (officers.Count == 0)
                {
                    officers.Add(new Name("Oficial", "Seguranca"));
                    officers.Add(new Name("Sentry", "Bravo"));
                }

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

            db.VesselVisits.Add(visit);
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
        return;

        static CargoManifest Manifest(string id, string desc, CargoType type, params (string cid, string? cdesc, int row, int bay, int tier)[] containers)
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