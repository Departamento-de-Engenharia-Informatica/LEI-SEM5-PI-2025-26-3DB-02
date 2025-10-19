using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Bootstrap;

/// <summary>
/// Bootstrapper that ensures a baseline <see cref="Dock"/> exists
/// for development/demo environments.
/// </summary>
/// <remarks>
/// Idempotent: if the dock already exists, no action is taken.
/// Associates the dock with the first available <see cref="VesselType"/>
/// and marks it as <see cref="AvailabilityType.Active"/>.
/// Runs under the <c>dev</c> profile.
/// </remarks>
public sealed class DockBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    /// <inheritdoc />
    public string Name => "v1.2_DockBootstrap";

    /// <inheritdoc />
    public string Profile => "dev";

    /// <summary>
    /// Inserts a sample dock ("Dock001") if it does not already exist.
    /// The dock is created with name "FeederDock 001", dimensions (150×25, draft 10),
    /// location ("PortA", "A01"), and allowed vessel types seeded from the database.
    /// </summary>
    /// <param name="ct">Cancellation token.</param>
    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        var feederId = new Name("Feeder", "Regional");
        var panamaxId = new Name("Panamax", "Canal");
        var postPanamaxId = new Name("PostPanamax", "Wide");
        var ulcvId = new Name("ULCV", "Ultra");

        var vtMap = await db.VesselTypes
            .Where(v => v.Id == feederId || v.Id == panamaxId || v.Id == postPanamaxId || v.Id == ulcvId)
            .ToDictionaryAsync(v => v.Id.AsString(), v => v, ct);

        vtMap.TryGetValue(feederId.AsString(), out var feederVt);
        vtMap.TryGetValue(panamaxId.AsString(), out var panamaxVt);
        vtMap.TryGetValue(postPanamaxId.AsString(), out var postPanamaxVt);
        vtMap.TryGetValue(ulcvId.AsString(), out var ulcvVt);

        var specs = new[]
        {
            // Feeder: terminal A, berth A01 — active
            new
            {
                Id = "Dock-FDR-1",
                Name = new Name("FeederDock", "Regional-A"),
                Length = 180, Depth = 12, MaxDraft = 10,
                Loc = new Location("PortA", "A01"),
                Availability = AvailabilityType.Active,
                Allowed = new[] { feederVt }.Where(v => v is not null).Cast<object>().ToArray(),
                Window = (UnavailabilityWindow?)null
            },

            // Panamax: terminal B, berth B02 — active
            new
            {
                Id = "Dock-PMX-1",
                Name = new Name("PanamaxDock", "Canal-B"),
                Length = 320, Depth = 15, MaxDraft = 12,
                Loc = new Location("PortA", "B02"),
                Availability = AvailabilityType.Active,
                Allowed = new[] { panamaxVt }.Where(v => v is not null).Cast<object>().ToArray(),
                Window = (UnavailabilityWindow?)null
            },

            // Post-Panamax: terminal C, berth C03 — unavailable (under maintenance)
            new
            {
                Id = "Dock-PPX-1",
                Name = new Name("PostPanamaxDock", "Wide-C"),
                Length = 360, Depth = 16, MaxDraft = 14,
                Loc = new Location("PortA", "C03"),
                Availability = AvailabilityType.Unavailable,
                Allowed = new[] { postPanamaxVt }.Where(v => v is not null).Cast<object>().ToArray(),
                Window = MaintenanceWindow("Scheduled fender replacement", UnavailabilityKind.Maintenance)
            }!,

            // ULCV: terminal D, berth D01 — out of service (construction work)
            new
            {
                Id = "Dock-ULC-1",
                Name = new Name("ULCVDock", "Ultra-D"),
                Length = 430, Depth = 18, MaxDraft = 16,
                Loc = new Location("PortA", "D01"),
                Availability = AvailabilityType.OutOfService,
                Allowed = new[] { ulcvVt }.Where(v => v is not null).Cast<object>().ToArray(),
                Window = MaintenanceWindow("Dredging and quay reinforcement", UnavailabilityKind.Maintenance)
            }!
        };

        foreach (var s in specs)
        {
            var dockId = new StringId<Dock>(s.Id);
            var exists = await db.Docks.AnyAsync(d => d.Id == dockId, ct);
            if (exists) continue;

            var dock = new Dock(
                id: dockId,
                name: s.Name,
                lengthM: s.Length,
                depthM: s.Depth,
                maxDraftM: s.MaxDraft,
                location: s.Loc,
                availability: s.Availability
            );

            if (s.Allowed.Length > 0)
                dock.ReplaceAllowedVesselTypes(s.Allowed.Cast<VesselType>()
                    .ToList());

            if (s.Availability != AvailabilityType.Active && s.Window is not null)
                dock.SetUnavailabilityWindow(s.Window);
            else
                dock.SetUnavailabilityWindow(null);

            db.Docks.Add(dock);
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
        return;

        static UnavailabilityWindow MaintenanceWindow(string reason, UnavailabilityKind kind) =>
            new(
                start: DateTime.UtcNow.AddDays(1).Date.AddHours(6),
                end: DateTime.UtcNow.AddDays(1).Date.AddHours(14),
                reason: reason,
                kind: kind
            );
    }
}