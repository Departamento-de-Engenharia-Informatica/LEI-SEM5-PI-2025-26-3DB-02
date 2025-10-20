using APBA_PortManagementAPI.Bootstrap.Shared;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Bootstrap
{

    /// <summary>
    /// Bootstrapper that ensures a baseline of <see cref="Qualification"/>
    /// for development/demo environments.
    /// </summary>
    /// <remarks>
    /// Idempotent: if the qualification already exists (by ID or Description), it's not inserted again.
    /// Runs under the <c>dev</c> profile.
    /// </remarks>
    public sealed class QualificationBootstrap(APBA_PortManagementDbContext db) : IDataBootstrapper
    {
        public string Name => "v1.6_QualificationBootstrap";
        
        public string Profile => "dev";

        /// <summary>
        /// Insert qualifications which are common on portuary operations, if they don't already exist.
        /// Usa o ID como 'code' e Description como nome legível (e.g., "STS Crane Operator").
        /// </summary>
        public async Task BootstrapAsync(CancellationToken ct = default)
        {

            var specs = new (string id, string description)[]
            {
                ("Q-STS-OP", "STS Crane Operator"),
                ("Q-RTG-OP", "RTG Crane Operator"),
                ("Q-TRK-DRV", "Truck Driver"),
                ("Q-TUG-MST", "Tug Master"),
                ("Q-SLG-RIG", "Slinging & Rigging"),
                ("Q-FST-AID1", "First Aid Level 1"),
                ("Q-IMDG", "IMDG Dangerous Goods Handling"),
                ("Q-REACH-OP", "Reach Stacker Operator")
            };
            
            // Para evitar múltiplas queries por item, carregamos IDs e descrições existentes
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
                
                // Se já existir por ID OU por descrição (case-insensitive), salta.
                if (existingIds.Contains(id) || existingDescs.Contains(normDesc))
                    continue;

                var qualification = Qualification.Create(id, description);
                db.Qualifications.Add(qualification);

                // Atualiza caches locais para prevenir duplicações dentro do mesmo run
                existingIds.Add(id);
                existingDescs.Add(normDesc);
            }
            
            if (db.ChangeTracker.HasChanges())
                await db.SaveChangesAsync(ct);
            
        }
    }

}