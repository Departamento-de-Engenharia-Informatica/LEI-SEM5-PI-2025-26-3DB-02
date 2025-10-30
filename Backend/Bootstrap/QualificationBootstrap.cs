using APBA_PortManagementAPI.Backend.Bootstrap.Shared;
using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Bootstrap
{
    /// <summary>
    /// Bootstrapper that ensures a baseline set of <see cref="Qualification"/> entries
    /// exists for development/demo environments.
    /// </summary>
    /// <remarks>
    /// Idempotent: if a qualification already exists (by ID or Description), it will not be inserted again.
    /// Runs under the <c>dev</c> profile.
    /// </remarks>
    public sealed class QualificationBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
    {
        /// <inheritdoc />
        public string Name => "v1.06_QualificationBootstrap";

        /// <inheritdoc />
        public string Profile => "dev";

        /// <summary>
        /// Inserts common port-operations qualifications if they do not already exist.
        /// Uses the ID as a code (e.g., "Q-STS-OP") and the Description as the human-readable name
        /// (e.g., "STS Crane Operator").
        /// </summary>
        /// <param name="ct">Cancellation token.</param>
        public async Task BootstrapAsync(CancellationToken ct = default)
        {
            var specs = new (string id, string description)[]
            {
                ("Q-STS-OP",   "STS Crane Operator"),
                ("Q-RTG-OP",   "RTG Crane Operator"),
                ("Q-TRK-DRV",  "Truck Driver"),
                ("Q-TUG-MST",  "Tug Master"),
                ("Q-SLG-RIG",  "Slinging & Rigging"),
                ("Q-FST-AID1", "First Aid Level 1"),
                ("Q-IMDG",     "IMDG Dangerous Goods Handling"),
                ("Q-REACH-OP", "Reach Stacker Operator")
            };

            // Load existing IDs and descriptions once to avoid per-item queries
            var existing = await db.Qualifications
                .AsNoTracking()
                .Select(q => new { q.Id, q.Description })
                .ToListAsync(ct);

            var existingIds = existing
                .Select(e => e.Id.AsString())
                .ToHashSet(StringComparer.Ordinal);

            var existingDescs = existing
                .Select(e => e.Description.Trim().ToLower())
                .ToHashSet(StringComparer.Ordinal);

            foreach (var (id, description) in specs)
            {
                var normDesc = (description ?? string.Empty).Trim().ToLower();

                // Skip if it already exists by ID OR by (case-insensitive) description
                if (existingIds.Contains(id) || existingDescs.Contains(normDesc))
                    continue;

                var qualification = Qualification.Create(id, description);
                db.Qualifications.Add(qualification);

                // Update local caches to prevent duplicates within the same run
                existingIds.Add(id);
                existingDescs.Add(normDesc);
            }

            if (db.ChangeTracker.HasChanges())
                await db.SaveChangesAsync(ct);
        }
    }
}
