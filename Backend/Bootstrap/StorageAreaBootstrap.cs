using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.StorageAreas;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Bootstrap;

/// <summary>
/// Bootstrapper that inserts a sample <see cref="StorageArea"/> for development/demo.
/// </summary>
/// <remarks>
/// Idempotent: if the storage area already exists, no action is taken.
/// Attempts to associate the area with an existing dock (e.g., "Dock001") if present.
/// Runs under the <c>dev</c> profile.
/// </remarks>
public sealed class StorageAreaBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    /// <inheritdoc />
    public string Name => "v1.03_StorageAreaBootstrap";

    /// <inheritdoc />
    public string Profile => "dev";
    
    /// <summary>
    /// Strongly typed specification used to bootstrap a <see cref="StorageArea"/>.
    /// </summary>
    private sealed record StorageAreaSpec(
        string Id,
        StorageType Type,
        int MaxTeu,
        int CurrentTeu,
        Location Location,
        string? Notes,
        List<string> DockIds
    );

    /// <summary>
    /// Bootstraps a realistic set of <see cref="StorageArea"/>s for development/demo,
    /// linked to existing docks when available.
    /// </summary>
    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        // List of port areas aligned with the docks defined in your DockBootstrap:
        // - Dock-FDR-1 (Feeder, A01)
        // - Dock-PMX-1 (Panamax, B02)
        // - Dock-PPX-1 (PostPanamax, C03) [may be unavailable]
        // - Dock-ULC-1 (ULCV, D01)        [may be out of service]
        var specs = new List<StorageAreaSpec>
        {
            new(
                Id: "SA-YARD-A-NORTH",
                Type: StorageType.Yard,
                MaxTeu: 12000,
                CurrentTeu: 4200,
                Location: new Location("PortA", "Y-A-N"),
                Notes: "General yard near A01; priority for feeder transshipment.",
                DockIds: ["Dock-FDR-1", "Dock-PMX-1", "Dock-PPX-1", "Dock-ULC-1"]
            ),
            new(
                Id: "SA-REEFER-B-EAST",
                Type: StorageType.Yard,
                MaxTeu: 6000,
                CurrentTeu: 2100,
                Location: new Location("PortA", "Y-B-E"),
                Notes: "Reefer plugs available; proximity to Panamax quay.",
                DockIds: ["Dock-PMX-1"]
            ),
            new(
                Id: "SA-WH-CENTRAL-01",
                Type: StorageType.Warehouse,
                MaxTeu: 3000,
                CurrentTeu: 800,
                Location: new Location("PortA", "WH-C-01"),
                Notes: "Covered warehouse for value-added and weather-sensitive cargo.",
                DockIds: ["Dock-PPX-1", "Dock-ULC-1"]
            )
        };
        
        var allDockIds = specs.SelectMany(s => s.DockIds)
            .Distinct(StringComparer.Ordinal)
            .Select(id => new StringId<Dock>(id))
            .ToList();

        var docksById = await db.Docks
            .Where(d => allDockIds.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id.AsString(), d => d, StringComparer.Ordinal, ct);

        foreach (var s in specs)
        {
            var areaId = new StringId<StorageArea>(s.Id);
            
            var exists = await db.StorageAreas.AnyAsync(a => a.Id == areaId, ct);
            if (exists) continue;
            
            var max = new TeuCapacity(s.MaxTeu);
            var cur = new TeuCapacity(Math.Min(s.CurrentTeu, s.MaxTeu));

            var area = new StorageArea(
                id: areaId,
                type: s.Type,
                maximumCapacity: max,
                currentOccupancy: cur,
                location: s.Location,
                complementaryInformation: s.Notes
            );
            
            foreach (var dockIdStr in s.DockIds.Distinct(StringComparer.Ordinal))
            {
                if (docksById.TryGetValue(dockIdStr, out var dock))
                {
                    area.AddDock(dock);
                }
            }

            db.StorageAreas.Add(area);
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
    }
}