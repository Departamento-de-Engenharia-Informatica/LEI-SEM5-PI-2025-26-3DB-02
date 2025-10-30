using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;

namespace APBA_PortManagementAPI.Backend.Bootstrap;

/// <summary>
/// Bootstrapper that ensures a baseline <see cref="VesselType"/> exists
/// for development and demo scenarios.
/// </summary>
/// <remarks>
/// Idempotent: if the vessel type already exists, no action is taken.
/// Runs under the <c>dev</c> profile.
/// </remarks>
public sealed class VesselTypeBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    /// <inheritdoc />
    public string Name => "v1.00_VesselTypeBootstrap";

    /// <inheritdoc />
    public string Profile => "dev";

    /// <summary>
    /// Inserts a sample <see cref="VesselType"/> ("Feeder 001") if it does not exist.
    /// </summary>
    /// <param name="ct">Cancellation token.</param>
    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        var items = new (Name Id, string Description, VesselDimension Dim, TeuCapacity Max)[]
        {
            (new Name("Feeder", "Regional"), "Small regional feeder vessel.",
                new VesselDimension(150, 25, 30), new TeuCapacity(500)),

            (new Name("Panamax", "Canal"), "Panamax vessel (fits original Panama locks).",
                new VesselDimension(294, 32, 50), new TeuCapacity(5000)),

            (new Name("PostPanamax", "Wide"), "Post-Panamax vessel (wider beam requirements).",
                new VesselDimension(336, 42, 60), new TeuCapacity(8000)),

            (new Name("ULCV", "Ultra"), "Ultra Large Container Vessel (18,000+ TEU).",
                new VesselDimension(400, 60, 70), new TeuCapacity(18000))
        };

        foreach (var (id, desc, dim, max) in items)
        {
            var exists = await db.VesselTypes.AnyAsync(v => v.Id == id, ct);
            if (exists) continue;

            db.VesselTypes.Add(VesselType.Create(id, desc, dim, max));
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
    }
}