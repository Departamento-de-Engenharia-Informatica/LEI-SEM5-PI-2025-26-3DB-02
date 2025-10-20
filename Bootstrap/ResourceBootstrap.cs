using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Bootstrap;

/// <summary>
/// Seeds a small set of Resources for dev/demo. Idempotent per Id.
/// </summary>
public sealed class ResourceBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
{
    public string Name    => "v1.2_ResourceBootstrap";
    public string Profile => "dev";

    public async Task BootstrapAsync(CancellationToken ct = default)
    {
        Console.WriteLine("[BOOT][Resource] starting…");

        var specs = new[]
        {
            new
            {
                Id = "RES-STS-1",
                Name = new Name("STS Crane", "Quay A"),
                Type = ResourceType.STS_Crane,
                Active = true,
                Availability = AvailabilityType.Active,
                Setup = new SetupTime(15, "Power-up & safety checks"),
                Capacity = new OperationalCapacity(30, 1, null),
                Window = (UnavailabilityWindow?)null
            },
            new
            {
                Id = "RES-YRD-1",
                Name = new Name("Yard Crane", "Block B"),
                Type = ResourceType.Yard_Crane,
                Active = true,
                Availability = AvailabilityType.Unavailable,
                Setup = new SetupTime(10, "Hydraulic warm-up"),
                Capacity = new OperationalCapacity(22, 1, null),
                // VO sem Kind:
                Window = new UnavailabilityWindow(
                    start: DateTime.UtcNow.Date.AddHours(6),
                    end:   DateTime.UtcNow.Date.AddHours(14),
                    reason:"Quarterly inspection")
            },
            new
            {
                Id = "RES-TRK-1",
                Name = new Name("Truck", "Internal Fleet 12"),
                Type = ResourceType.Truck,
                Active = true,
                Availability = AvailabilityType.Active,
                Setup = (SetupTime?)null,
                Capacity = new OperationalCapacity(null, 1, 35),
                Window = (UnavailabilityWindow?)null
            },
            new
            {
                Id = "RES-TRC-1",
                Name = new Name("Terminal Tractor", "Yard Link 03"),
                Type = ResourceType.Terminal_Tractor,
                Active = true,
                Availability = AvailabilityType.OutOfService,
                Setup = (SetupTime?)null,
                Capacity = new OperationalCapacity(null, 1, 28),
                // VO sem Kind:
                Window = new UnavailabilityWindow(
                    start: DateTime.UtcNow.Date.AddDays(1).AddHours(7),
                    end:   DateTime.UtcNow.Date.AddDays(1).AddHours(11),
                    reason:"Engine overhaul")
            }
        };

        foreach (var s in specs)
        {
            var rid = new StringId<Resource>(s.Id);
            var exists = await db.Resources.AnyAsync(r => r.Id == rid, ct);
            if (exists)
            {
                Console.WriteLine($"[BOOT][Resource] skip existing: {s.Id}");
                continue;
            }

            var resource = new Resource(
                id: s.Id,
                name: s.Name,
                resourceType: s.Type,
                setup: s.Setup,
                capacity: s.Capacity,
                availabilityType: s.Availability,
                active: s.Active
            );

            if (s.Availability != AvailabilityType.Active && s.Window is not null)
                resource.PutUnavailability(s.Window);
            else
                resource.PutUnavailability(null);

            await db.Resources.AddAsync(resource, ct);
            Console.WriteLine($"[BOOT][Resource] inserted: {s.Id}");
        }

        if (db.ChangeTracker.HasChanges())
        {
            await db.SaveChangesAsync(ct);
            Console.WriteLine("[BOOT][Resource] committed changes");
        }
        else
        {
            Console.WriteLine("[BOOT][Resource] no changes to commit");
        }
    }
}
