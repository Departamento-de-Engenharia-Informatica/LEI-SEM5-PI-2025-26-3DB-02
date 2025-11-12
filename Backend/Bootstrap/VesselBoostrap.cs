using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.Vessels;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Name = APBA_PortManagementAPI.Backend.Domain.ValueObjects.Name;
using TaxNumber = APBA_PortManagementAPI.Backend.Domain.ValueObjects.TaxNumber;

namespace APBA_PortManagementAPI.Backend.Bootstrap;

/// <summary>
/// Bootstrapper that ensures baseline <see cref="Vessel"/> entities exist
/// for development/demo environments.
/// </summary>
/// <remarks>
/// Idempotent: if a vessel already exists (same IMO), no action is taken.
/// Resolves <see cref="VesselType"/> and <see cref="ShippingAgentOrg"/> from the database,
/// creating them if missing. Runs under the <c>dev</c> profile.
/// </remarks>
public sealed class VesselBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    /// <inheritdoc />
    public string Name => "v1.01_VesselBootstrap";

    /// <inheritdoc />
    public string Profile => "dev";

    /// <summary>
    /// Inserts sample vessels if they do not already exist in the database.
    /// </summary>
    /// <param name="ct">Cancellation token.</param>
    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        // Predefined vessel type names
        var containerId = new Name("ULCV", "Ultra");
        var panamaxId = new Name("Panamax", "Canal");
        var feederId = new Name("Feeder", "Regional");

        // Load existing vessel types
        var vtMap = await db.VesselTypes
            .Where(v => v.Id == containerId || v.Id == panamaxId || v.Id == feederId)
            .ToDictionaryAsync(v => v.Id.AsString(), v => v, ct);

        vtMap.TryGetValue(containerId.AsString(), out var containerVt);
        vtMap.TryGetValue(panamaxId.AsString(), out var panamaxVt);
        vtMap.TryGetValue(feederId.AsString(), out var feederVt);

        // --- Criar UMA org por vessel (apenas o necessário) ---
        // Evergreen (para ULCV)
        var evergreenName = new Name("Evergreen", "Marine");
        var evergreenOrg = await db.ShippingAgentOrgs
            .FirstOrDefaultAsync(sa => sa.Name == evergreenName, ct);
        if (evergreenOrg is null)
        {
            evergreenOrg = new ShippingAgentOrg(
                id: new TaxNumber("123456789"),
                name: evergreenName,
                address: new Address("Demo Street 1", "Genoa", "16121", "Italy")
            );
            db.ShippingAgentOrgs.Add(evergreenOrg);
        }

        // MSC (para Panamax)
        var mscName = new Name("MSC", "Shipping");
        var mscOrg = await db.ShippingAgentOrgs
            .FirstOrDefaultAsync(sa => sa.Name == mscName, ct);
        if (mscOrg is null)
        {
            mscOrg = new ShippingAgentOrg(
                id: new TaxNumber("234567890"),
                name: mscName,
                address: new Address("Rua da Doca", "Madrid", "12011", "Spain")
            );
            db.ShippingAgentOrgs.Add(mscOrg);
        }

        // Feeder Lines (para Feeder)
        var feederName = new Name("Feeder", "Lines");
        var feederOrg = await db.ShippingAgentOrgs
            .FirstOrDefaultAsync(sa => sa.Name == feederName, ct);
        if (feederOrg is null)
        {
            feederOrg = new ShippingAgentOrg(
                id: new TaxNumber("345678901"),
                name: feederName,
                address: new Address("Rue du Port 2", "Paris", "18989", "France")
            );
            db.ShippingAgentOrgs.Add(feederOrg);
        }

        // --- Especificações dos navios (cada um com a SUA org) ---
        var specs = new[]
        {
            new
            {
                Imo = new Imo(1234567),
                Name = new Name("Ever", "Glory"),
                Description = "Large container ship for East Asia–Europe route.",
                Type = containerVt,
                Priority = VesselPriority.High,
                Operator = new Name("John", "Doe"),
                Owner = evergreenOrg
            },
            new
            {
                Imo = new Imo(7654329),
                Name = new Name("MSC", "Horizon"),
                Description = "Panamax-class vessel operated by MSC.",
                Type = panamaxVt,
                Priority = VesselPriority.Normal,
                Operator = new Name("Alice", "Smith"),
                Owner = mscOrg
            },
            new
            {
                Imo = new Imo(9876543),
                Name = new Name("Feeder", "Alpha"),
                Description = "Small regional feeder vessel serving intra-Asia routes.",
                Type = feederVt,
                Priority = VesselPriority.Low,
                Operator = new Name("Bob", "Johnson"),
                Owner = feederOrg
            },

            new
            {
                Imo = new Imo(1122336),
                Name = new Name("Ever", "Pride"),
                Description = "ULCV sister ship for high-priority routes.",
                Type = containerVt,
                Priority = VesselPriority.High,
                Operator = new Name("Marco", "Rossi"),
                Owner = evergreenOrg
            },
            new
            {
                Imo = new Imo(2233443),
                Name = new Name("MSC", "Aurora"),
                Description = "Panamax-class, Atlantic service.",
                Type = panamaxVt,
                Priority = VesselPriority.Normal,
                Operator = new Name("Laura", "Gonzalez"),
                Owner = mscOrg
            },
            new
            {
                Imo = new Imo(3344550),
                Name = new Name("Feeder", "Beta"),
                Description = "Regional feeder for short-sea ops.",
                Type = feederVt,
                Priority = VesselPriority.Low,
                Operator = new Name("Kenji", "Sato"),
                Owner = feederOrg
            },
            new
            {
                Imo = new Imo(4455667),
                Name = new Name("Feeder", "Gamma"),
                Description = "Regional feeder, night shifts.",
                Type = feederVt,
                Priority = VesselPriority.Low,
                Operator = new Name("Sofia", "Silva"),
                Owner = feederOrg
            },
            new
            {
                Imo = new Imo(5566774),
                Name = new Name("Ever", "Summit"),
                Description = "ULCV for Europe–US East Coast.",
                Type = containerVt,
                Priority = VesselPriority.High,
                Operator = new Name("Peter", "Kowalski"),
                Owner = evergreenOrg
            },
            new
            {
                Imo = new Imo(6677881),
                Name = new Name("MSC", "Nova"),
                Description = "Panamax-class with reefer focus.",
                Type = panamaxVt,
                Priority = VesselPriority.Normal,
                Operator = new Name("Amira", "Hassan"),
                Owner = mscOrg
            },
            new
            {
                Imo = new Imo(2345686),
                Name = new Name("MSC", "Orion"),
                Description = "Panamax-class with general cargo focus.",
                Type = panamaxVt,
                Priority = VesselPriority.Normal,
                Operator = new Name("Amira", "Hassan"),
                Owner = mscOrg
            },
            new
            {
                Imo = new Imo(3456781),
                Name = new Name("CMA", "Polaris"),
                Description = "Feedership for short-sea routes.",
                Type = containerVt,
                Priority = VesselPriority.Normal,
                Operator = new Name("Luis", "Ferreira"),
                Owner = evergreenOrg
            },
            new
            {
                Imo = new Imo(4567898),
                Name = new Name("HPL", "Aurora"),
                Description = "ULCV for Asia-Europe trunk service.",
                Type = feederVt,
                Priority = VesselPriority.High,
                Operator = new Name("Carla", "Santos"),
                Owner = feederOrg
            },
            new
            {
                Imo = new Imo(5678905),
                Name = new Name("EVER", "Zenith"),
                Description = "Panamax-class with reefer focus.",
                Type = panamaxVt,
                Priority = VesselPriority.Normal,
                Operator = new Name("Igor", "Silva"),
                Owner = mscOrg
            }
        };

        foreach (var s in specs)
        {
            // Skip if vessel exists
            if (await db.Vessels.AnyAsync(v => v.Id == s.Imo, ct))
                continue;

            // Ensure vessel type exists
            var vt = s.Type ?? VesselType.Create(
                s.Type?.Id ?? new Name("Unknown", "Type"),
                s.Type?.Description ?? "Auto-created",
                new VesselDimension(200, 30, 40),
                new TeuCapacity(1000)
            );

            if (s.Type is null)
                db.VesselTypes.Add(vt);


            // Create vessel
            var vessel = new Vessel(s.Imo, s.Name, s.Description, vt, s.Priority, s.Operator, s.Owner);
            db.Vessels.Add(vessel);
        }

        if (db.ChangeTracker.HasChanges())
            await db.SaveChangesAsync(ct);
    }
}