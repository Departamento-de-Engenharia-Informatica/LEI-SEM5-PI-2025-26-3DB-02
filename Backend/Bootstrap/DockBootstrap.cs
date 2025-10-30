using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Resources;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;

namespace APBA_PortManagementAPI.Backend.Bootstrap;

/// <summary>
/// Development/demo bootstrapper that seeds a baseline set of <see cref="Dock"/> aggregates,
/// links them with existing <see cref="VesselType"/> entities, and attaches sample
/// <see cref="Resource"/> instances to each dock (1:N).
/// </summary>
/// <remarks>
/// - Idempotent: if an entity already exists by its ID, it will not be duplicated.<br/>
/// - Scope: Runs under the <c>dev</c> profile only.<br/>
/// - Relationship model: one <see cref="Dock"/> → many <see cref="Resource"/>; each <see cref="Resource"/> belongs to exactly one dock (via FK).
/// </remarks>
public sealed class DockBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    /// <inheritdoc />
    public string Name => "v1.02_DockBootstrap";

    /// <inheritdoc />
    public string Profile => "dev";

    /// <summary>
    /// Inserts a small catalog of docks (Feeder, Panamax, Post-Panamax, ULCV) if they are missing.
    /// Each dock is optionally linked to allowed <see cref="VesselType"/>s and is provisioned
    /// with example <see cref="Resource"/>s. Unavailability windows are applied where appropriate.
    /// </summary>
    /// <param name="ct">Cancellation token.</param>
    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        // Resolve well-known vessel type identifiers used by the sample docks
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

        // Dock specifications (including example resources to attach)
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

            // 2) For each resource in the spec: create or reuse, then set the FK (DockId)
            foreach (var res in s.Resources)
            {
                var rid = new StringId<Resource>(res.Id.AsString());
                var existing = await db.Resources.FirstOrDefaultAsync(r => r.Id == rid, ct);

                if (existing is null)
                {
                    // New resource → set shadow FK as StringId<Dock> (typed, not a plain string)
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

        /// <summary>
        /// Builds a standard maintenance <see cref="UnavailabilityWindow"/> for sample data.
        /// </summary>
        static UnavailabilityWindow MaintenanceWindow(string reason, UnavailabilityKind kind) =>
            new(
                start: DateTime.UtcNow.AddDays(1).Date.AddHours(6),
                end:   DateTime.UtcNow.AddDays(1).Date.AddHours(14),
                reason: reason,
                kind:   kind
            );

        /// <summary>
        /// Creates a <see cref="Resource"/> with optional setup and capacity value objects.
        /// </summary>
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
