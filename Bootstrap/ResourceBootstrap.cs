using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Bootstrap
{
    /// <summary>
    /// Development bootstrapper that seeds/updates <see cref="Resource"/> entities and attaches
    /// the appropriate <see cref="Qualification"/> entries.
    /// </summary>
    /// <remarks>
    /// - Never instantiate <see cref="ResourceQualification"/> directly; always use <see cref="Resource.AddQualification(Qualification)"/>.<br/>
    /// - To set <c>DockId</c> without loading the <see cref="Dock"/> aggregate, assign the shadow FK via
    ///   <c>Entry(resource).Property(...).CurrentValue</c>.<br/>
    /// - Every resource must end up with at least one qualification. Missing ones are created and attached.
    /// </remarks>
    public sealed class ResourceBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
    {
        /// <inheritdoc />
        public string Name    => "v1.07_ResourceBootstrap";

        /// <inheritdoc />
        public string Profile => "dev";

        /// <summary>
        /// Ensures a baseline set of resources exists, updates existing rows, and guarantees
        /// every resource has at least one qualification.
        /// </summary>
        /// <param name="ct">Cancellation token.</param>
        public async Task BootstrapAsync(CancellationToken ct = default)
        {
            Console.WriteLine("[BOOT][Resource] starting…");

            static SetupTime? Setup(int? minutes, string? description)
                => (minutes is null && string.IsNullOrWhiteSpace(description))
                    ? null
                    : new SetupTime(minutes ?? 0, description);

            static OperationalCapacity? Cap(float? cph, float? cpt, float? spd)
                => (cph is null && cpt is null && spd is null)
                    ? null
                    : new OperationalCapacity(cph, cpt, spd);

            // Canonical qualification codes to ensure baseline coverage
            var canonicalCodes = new[] { "Q-STS-OP", "Q-RTG-OP", "Q-TRK-DRV", "Q-TUG-MST", "Q-SLG-RIG", "Q-FST-AID1" };
            var canonicalIds   = canonicalCodes.Select(c => new StringId<Qualification>(c)).ToArray();

            var qualsById = await db.Qualifications
                .Where(q => canonicalIds.Contains(q.Id))
                .ToDictionaryAsync(q => q.Id.AsString(), q => q, ct);

            // Create any missing canonical qualifications with simple descriptions
            foreach (var code in canonicalCodes)
            {
                if (!qualsById.ContainsKey(code))
                {
                    var created = Qualification.Create(code, code.Replace('-', ' '));
                    db.Qualifications.Add(created);
                    qualsById[code] = created;
                    Console.WriteLine($"[BOOT][Resource] Created missing qualification '{code}'.");
                }
            }

            // Default qualification per resource type (fallback to First Aid if unknown)
            string MapDefaultQual(ResourceType type) => type switch
            {
                ResourceType.STS_Crane        => "Q-STS-OP",
                ResourceType.Yard_Crane       => "Q-RTG-OP",
                ResourceType.Truck            => "Q-TRK-DRV",
                ResourceType.Terminal_Tractor => "Q-TUG-MST",
                _                             => "Q-FST-AID1"
            };

            // Declarative sample specs — each includes at least one qualification
            var specs = new[]
            {
                new {
                    Id = "RES-STS-001",
                    Name = new Name("STS Crane 1"),
                    Type = ResourceType.STS_Crane,
                    Active = true,
                    Availability = AvailabilityType.Active,
                    Setup = Setup(15, "Hydraulic warm-up"),
                    Cap   = Cap(35, null, null),
                    Quals = new[] { "Q-STS-OP", "Q-FST-AID1" },
                    PreferredDockId = "Dock-FDR-1"
                },
                new {
                    Id = "RES-RTG-001",
                    Name = new Name("RTG Crane 1"),
                    Type = ResourceType.Yard_Crane,
                    Active = true,
                    Availability = AvailabilityType.Active,
                    Setup = Setup(10, "Cable alignment"),
                    Cap   = Cap(25, null, null),
                    Quals = new[] { "Q-RTG-OP" },
                    PreferredDockId = "Dock-PMX-1"
                },
                new {
                    Id = "RES-TUG-001",
                    Name = new Name("Tug Master 1"),
                    Type = ResourceType.Terminal_Tractor,
                    Active = true,
                    Availability = AvailabilityType.Unavailable,
                    Setup = Setup(5, "Routine checkup"),
                    Cap   = Cap(null, 1, 35),
                    Quals = new[] { "Q-TUG-MST", "Q-FST-AID1" },
                    PreferredDockId = "Dock-PPX-1"
                },
                new {
                    Id = "RES-UNASSIGNED-01",
                    Name = new Name("Spare Mobile Unit"),
                    Type = ResourceType.Other,
                    Active = true,
                    Availability = AvailabilityType.Active,
                    Setup = (SetupTime?)null,
                    Cap   = (OperationalCapacity?)null,
                    Quals = new[] { "Q-SLG-RIG" },
                    PreferredDockId = ""
                }
            };

            // Cache existing resource IDs to choose between insert vs update
            var existingIds = await db.Resources.AsNoTracking()
                .Select(r => r.Id.AsString())
                .ToListAsync(ct);
            var existsSet = existingIds.ToHashSet(StringComparer.Ordinal);

            var toInsert = new List<Resource>();

            foreach (var s in specs)
            {
                var rid = new StringId<Resource>(s.Id);

                void EnsureAtLeastOneQualification(Resource r)
                {
                    if (r.Qualifications.Count == 0)
                    {
                        var fallbackCode = MapDefaultQual(r.ResourceType);
                        var fallback = qualsById[fallbackCode];
                        r.AddQualification(fallback);
                        Console.WriteLine($"[BOOT][Resource] Fallback '{fallbackCode}' added to {r.Id.AsString()}.");
                    }
                }

                if (!existsSet.Contains(s.Id))
                {
                    // Create new resource
                    var resource = new Resource(
                        id: s.Id,
                        name: s.Name,
                        resourceType: s.Type,
                        setup: s.Setup,
                        capacity: s.Cap,
                        availabilityType: s.Availability,
                        active: s.Active
                    );

                    // Set Dock FK without loading the dock aggregate
                    if (!string.IsNullOrWhiteSpace(s.PreferredDockId))
                    {
                        var dk = new StringId<Dock>(s.PreferredDockId);
                        var dockExists = await db.Docks.AnyAsync(d => d.Id == dk, ct);
                        if (dockExists)
                        {
                            db.Entry(resource).Property<StringId<Dock>?>("DockId").CurrentValue = dk;
                        }
                        else
                        {
                            Console.WriteLine($"[BOOT][Resource][warn] Dock '{s.PreferredDockId}' not found; continuing without FK.");
                        }
                    }

                    // Attach declared qualifications
                    foreach (var code in s.Quals.Distinct(StringComparer.Ordinal))
                    {
                        if (qualsById.TryGetValue(code, out var q))
                        {
                            try { resource.AddQualification(q); }
                            catch (Exception ex)
                            { Console.WriteLine($"[BOOT][Resource] skip qual {code} for {s.Id}: {ex.Message}"); }
                        }
                    }

                    // Enforce at least one qualification
                    EnsureAtLeastOneQualification(resource);

                    toInsert.Add(resource);
                    Console.WriteLine($"[BOOT][Resource] Will insert: {s.Id} - {s.Name.AsString()}");
                }
                else
                {
                    // Update path: load tracked entity including qualifications
                    var existing = await db.Resources
                        .Include(r => r.Qualifications)
                        .FirstAsync(r => r.Id == rid, ct);

                    // Update scalar/VO fields
                    existing.UpdateName(s.Name);
                    existing.ChangeType(s.Type);
                    existing.PutSetup(s.Setup);
                    existing.PutCapacity(s.Cap);
                    existing.SetAvailability(s.Availability);
                    if (existing.Active != s.Active)
                    {
                        if (s.Active) existing.Activate();
                        else existing.Deactivate();
                    }

                    // Optionally sync Dock FK (ignore when empty)
                    if (!string.IsNullOrWhiteSpace(s.PreferredDockId))
                    {
                        var dockId = new StringId<Dock>(s.PreferredDockId);
                        if (existing.DockId?.AsString() != dockId.AsString())
                        {
                            db.Entry(existing).Property<StringId<Dock>?>("DockId").CurrentValue = dockId;
                        }
                    }

                    // Make qualifications match the spec (add missing, remove extra)
                    var have = existing.Qualifications.Select(q => q.Id.AsString())
                        .ToHashSet(StringComparer.Ordinal);

                    var want = s.Quals.Distinct(StringComparer.Ordinal).ToHashSet(StringComparer.Ordinal);

                    foreach (var q in existing.Qualifications.Where(q => !want.Contains(q.Id.AsString())).ToList())
                        existing.RemoveQualification(q);

                    foreach (var code in want.Except(have))
                    {
                        if (qualsById.TryGetValue(code, out var q))
                            existing.AddQualification(q);
                    }

                    // Enforce at least one qualification
                    EnsureAtLeastOneQualification(existing);
                }
            }

            if (toInsert.Count > 0)
                await db.Resources.AddRangeAsync(toInsert, ct);

            // Global backfill: ensure every resource in the DB has at least one qualification
            var allWithoutQuals = await db.Resources
                .Include(r => r.Qualifications)
                .Where(r => !r.Qualifications.Any())
                .ToListAsync(ct);

            foreach (var r in allWithoutQuals)
            {
                var code = MapDefaultQual(r.ResourceType);
                var q = qualsById[code];
                r.AddQualification(q);
                Console.WriteLine($"[BOOT][Resource] Global backfill: added '{code}' to {r.Id.AsString()}.");
            }

            await db.SaveChangesAsync(ct);
            Console.WriteLine($"[BOOT][Resource] Upsert done. Inserted: {toInsert.Count}, Updated: {specs.Length - toInsert.Count}, Backfilled: {allWithoutQuals.Count}.");
        }
    }
}
