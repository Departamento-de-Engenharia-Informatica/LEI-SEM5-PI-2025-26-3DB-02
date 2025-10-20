using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Bootstrap;

/// <summary>
/// Bootstrapper that ensures baseline <see cref="Vessel"/> entities exist
/// for development and demo scenarios.
/// </summary>
/// <remarks>
/// Idempotent: if a vessel already exists (same IMO), no action is taken.
/// Runs under the <c>dev</c> profile.
/// </remarks>
public sealed class VesselBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    public string Name => "v1.1_VesselBootstrap";
    public string Profile => "dev";

    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        // Load existing vessel types into a dictionary keyed by Name (value object)
        var vesselTypes = await db.VesselTypes
            .ToDictionaryAsync(v => v.Id, v => v, ct);

        // Sample vessels with VesselTypeId as Name value objects
        var items = new (Imo Id, Name Name, string Description, Name VesselTypeId, VesselPriority Priority, Name Operator)[]
        {
            (
                new Imo(1234567),
                new Name("Ever", "Glory"),
                "Large container ship for East Asia–Europe route.",
                new Name("ULCV", "Ultra"),
                VesselPriority.High,
                new Name("Evergreen", "Marine")
            ),
            (
                new Imo(7654329),
                new Name("MSC", "Horizon"),
                "Panamax-class vessel operated by MSC.",
                new Name("Panamax", "Canal"),
                VesselPriority.Normal,
                new Name("Mediterranean", "Shipping Company")
            ),
            (
                new Imo(9876543),
                new Name("Feeder", "Alpha"),
                "Small regional feeder vessel serving intra-Asia routes.",
                new Name("Feeder", "Regional"),
                VesselPriority.Low,
                new Name("Regional", "Shipping Ltd")
            )
        };

        foreach (var (imo, name, desc, vesselTypeId, priority, op) in items)
        {
            // Skip if vessel already exists
            var exists = await db.Vessels.AnyAsync(v => v.Id == imo, ct);
            if (exists) continue;

            // Try to get the matching VesselType from the dictionary
            if (!vesselTypes.TryGetValue(vesselTypeId, out var vesselType))
            {
                // If it doesn't exist, create a default one
                vesselType = VesselType.Create(
                    vesselTypeId,
                    $"{vesselTypeId} (auto-created)",
                    new VesselDimension(200, 30, 40),
                    new TeuCapacity(1000)
                );

                db.VesselTypes.Add(vesselType);
                vesselTypes[vesselTypeId] = vesselType; // add to dictionary for further lookups
            }

            // Now create the vessel referencing the resolved VesselType
            db.Vessels.Add(new Vessel(imo, name, desc, vesselType, priority, op));
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
    }
}
