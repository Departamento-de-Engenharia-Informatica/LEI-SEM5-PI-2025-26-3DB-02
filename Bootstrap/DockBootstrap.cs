using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Bootstrap;

/// <summary>
/// Development/demo bootstrapper that inserts a baseline of <see cref="Dock"/> aggregates,
/// links them to existing <see cref="VesselType"/>s, and (importantly) attaches sample
/// <see cref="Resource"/>s to each dock via the 1:N relationship (Resource has a DockId FK).
/// </summary>
/// <remarks>
/// - Idempotent: if an entity already exists by Id, it won't be duplicated.
/// - Runs under the <c>dev</c> profile.
/// - Relationship model: One Dock → Many Resources; each Resource belongs to exactly one Dock.
/// </remarks>
public sealed class DockBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    /// <inheritdoc />
    public string Name => "v1.2_DockBootstrap";

    /// <inheritdoc />
    public string Profile => "dev";

    /// <summary>
    /// Inserts a sample set of docks (Feeder, Panamax, Post-Panamax, ULCV) if missing.
    /// Each dock is linked to allowed <see cref="VesselType"/>s and gets example resources.
    /// </summary>
    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        // Resolve a few vessel types by well-known Name keys
        var feederId      = new Name("Feeder", "Regional");
        var panamaxId     = new Name("Panamax", "Canal");
        var postPanamaxId = new Name("PostPanamax", "Wide");
        var ulcvId        = new Name("ULCV", "Ultra");

        var vtMap = await db.VesselTypes
            .Where(v => v.Id == feederId || v.Id == panamaxId || v.Id == postPanamaxId || v.Id == ulcvId)
            .ToDictionaryAsync(v => v.Id.AsString(), v => v, ct);

        vtMap.TryGetValue(feederId.AsString(), out var feederVt);
        vtMap.TryGetValue(panamaxId.AsString(), out var panamaxVt);
        vtMap.TryGetValue(postPanamaxId.AsString(), out var postPanamaxVt);
        vtMap.TryGetValue(ulcvId.AsString(), out var ulcvVt);

        // Dock specifications + sample resources to attach
        var specs = new[]
        {
            // Feeder: terminal A, berth A01 — Active
            new
            {
                Id = "Dock-FDR-1",
                Name = new Name("FeederDock", "Regional-A"),
                Length = 180f, Depth = 12f, MaxDraft = 10f,
                Loc = new Location("PortA", "A01"),
                Availability = AvailabilityType.Active,
                Allowed = new[] { feederVt }.Where(v => v is not null).Cast<VesselType>().ToList(),
                Window = (UnavailabilityWindow?)null,
                Resources = new[]
                {
                    BuildRes("RES-FDR-STS-01", new Name("STS", "Crane01"), ResourceType.STS_Crane,
                             AvailabilityType.Active, 10, "Safety checks", 30, 1, null),
                    BuildRes("RES-FDR-YCR-10", new Name("Yard", "Crane10"), ResourceType.Yard_Crane,
                             AvailabilityType.Active, 5, "Warm-up", 22, 1, null)
                }
            },

            // Panamax: terminal B, berth B02 — Active
            new
            {
                Id = "Dock-PMX-1",
                Name = new Name("PanamaxDock", "Canal-B"),
                Length = 320f, Depth = 15f, MaxDraft = 12f,
                Loc = new Location("PortA", "B02"),
                Availability = AvailabilityType.Active,
                Allowed = new[] { panamaxVt }.Where(v => v is not null).Cast<VesselType>().ToList(),
                Window = (UnavailabilityWindow?)null,
                Resources = new[]
                {
                    BuildRes("RES-PMX-TRK-12", new Name("Truck", "Internal12"), ResourceType.Truck,
                             AvailabilityType.Active, null, null, null, 1, 35),
                    BuildRes("RES-PMX-TTR-20", new Name("Terminal", "Tractor20"), ResourceType.Terminal_Tractor,
                             AvailabilityType.Active, null, null, null, 1, 28)
                }
            },

            // Post-Panamax: terminal C, berth C03 — Unavailable (maintenance)
            new
            {
                Id = "Dock-PPX-1",
                Name = new Name("PostPanamaxDock", "Wide-C"),
                Length = 360f, Depth = 16f, MaxDraft = 14f,
                Loc = new Location("PortA", "C03"),
                Availability = AvailabilityType.Unavailable,
                Allowed = new[] { postPanamaxVt }.Where(v => v is not null).Cast<VesselType>().ToList(),
                Window = MaintenanceWindow("Scheduled fender replacement", UnavailabilityKind.Maintenance),
                Resources = new[]
                {
                    BuildRes("RES-PPX-STS-02", new Name("STS", "Crane02"), ResourceType.STS_Crane,
                             AvailabilityType.Unavailable, 10, "Lock-out tag-out", 28, 1, null)
                }
            },

            // ULCV: terminal D, berth D01 — OutOfService (construction)
            new
            {
                Id = "Dock-ULC-1",
                Name = new Name("ULCVDock", "Ultra-D"),
                Length = 430f, Depth = 18f, MaxDraft = 16f,
                Loc = new Location("PortA", "D01"),
                Availability = AvailabilityType.OutOfService,
                Allowed = new[] { ulcvVt }.Where(v => v is not null).Cast<VesselType>().ToList(),
                Window = MaintenanceWindow("Dredging and quay reinforcement", UnavailabilityKind.Maintenance),
                Resources = new[]
                {
                    BuildRes("RES-ULC-YCR-15", new Name("Yard", "Crane15"), ResourceType.Yard_Crane,
                             AvailabilityType.OutOfService, 5, "Secured", 20, 1, null)
                }
            }
        };

        foreach (var s in specs)
        {
            var dockId = new StringId<Dock>(s.Id);
            var exists = await db.Docks.AnyAsync(d => d.Id == dockId, ct);
            if (exists) continue;

            // 1) Create dock and persist (ensures PK is tracked before FK assignment)
            var dock = new Dock(
                id: dockId,
                name: s.Name,
                lengthM: s.Length,
                depthM: s.Depth,
                maxDraftM: s.MaxDraft,
                location: s.Loc,
                availability: s.Availability
            );

            if (s.Allowed.Count > 0) dock.ReplaceAllowedVesselTypes(s.Allowed);

            if (s.Availability != AvailabilityType.Active && s.Window is not null)
                dock.SetUnavailabilityWindow(s.Window);
            else
                dock.SetUnavailabilityWindow(null);

            db.Docks.Add(dock);
            await db.SaveChangesAsync(ct); // Persist to enable FK assignment on resources

            // 2) For each resource in spec: create or reuse, then set the FK (DockId)
            foreach (var res in s.Resources)
            {
                var rid = new StringId<Resource>(res.Id.AsString());
                var existing = await db.Resources.FirstOrDefaultAsync(r => r.Id == rid, ct);

                if (existing is null)
                {
                    // New resource → set shadow FK as StringId<Dock> (NOT string)
                    db.Entry(res).Property("DockId").CurrentValue = dock.Id;
                    db.Resources.Add(res);
                }
                else
                {
                    // Existing resource → ensure FK points to this dock if not set
                    var currentDockId = db.Entry(existing).Property<StringId<Dock>>("DockId").CurrentValue;
                    if (currentDockId is null || currentDockId.AsString() is null or "")
                    {
                        db.Entry(existing).Property("DockId").CurrentValue = dock.Id;
                    }
                }
            }
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
        return;

        /// <summary>Helper: builds a maintenance unavailability window.</summary>
        static UnavailabilityWindow MaintenanceWindow(string reason, UnavailabilityKind kind) =>
            new(
                start: DateTime.UtcNow.AddDays(1).Date.AddHours(6),
                end:   DateTime.UtcNow.AddDays(1).Date.AddHours(14),
                reason: reason,
                kind:   kind
            );

        /// <summary>Helper: creates a <see cref="Resource"/> with optional setup/capacity.</summary>
        static Resource BuildRes(
            string id,
            Name name,
            ResourceType type,
            AvailabilityType availability,
            int? setupMin,
            string? setupDesc,
            float? cph,
            float? cpt,
            float? speed)
        {
            var setup = (setupMin is null && string.IsNullOrWhiteSpace(setupDesc))
                ? null
                : new SetupTime(setupMin ?? 0, setupDesc);

            var capacity = (cph is null && cpt is null && speed is null)
                ? null
                : new OperationalCapacity(cph, cpt, speed);

            return new Resource(
                id: id,
                name: name,
                resourceType: type,
                setup: setup,
                capacity: capacity,
                availabilityType: availability,
                active: true
            );
        }
    }
}
