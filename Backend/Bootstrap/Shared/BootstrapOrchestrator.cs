using System.Diagnostics;
using APBA_PortManagementAPI.Backend.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Backend.Bootstrap.Shared;

/// <summary>
/// Coordinates the execution of registered <see cref="IDataBootstrapper"/> implementations
/// in a controlled, idempotent, and observable way.
/// </summary>
/// <remarks>
/// <para>
/// Behavior:
/// </para>
/// <list type="bullet">
///   <item><description>Filters bootstrappers by <c>profile</c> (e.g., <c>dev</c>, <c>default</c>).</description></item>
///   <item><description>Ensures each bootstrapper runs at most once per profile by recording runs in <see cref="BootstrapHistory"/>.</description></item>
///   <item><description>Executes all selected bootstrappers inside a single DB transaction.</description></item>
///   <item><description>Emits structured log messages (start/skip/finish) including elapsed time.</description></item>
/// </list>
/// </remarks>
/// <param name="db">Application <see cref="APBA_PortManagementDbContext"/> used for persistence and transactions.</param>
/// <param name="bootstrappers">Discovered bootstrappers to coordinate.</param>
/// <param name="logger">Logger for progress and diagnostic output.</param>
public sealed class BootstrapOrchestrator(
    APBA_PortManagementDbContext db,
    IEnumerable<IDataBootstrapper> bootstrappers,
    ILogger<BootstrapOrchestrator> logger)
{
    /// <summary>
    /// Runs all eligible bootstrappers for the given <paramref name="profile"/> in a single transaction.
    /// </summary>
    /// <param name="profile">
    /// Execution profile to filter by (e.g., <c>"default"</c>, <c>"dev"</c>, <c>"prod"</c>).
    /// Bootstrappers whose <see cref="IDataBootstrapper.Profile"/> matches the provided value
    /// or equals <c>"default"</c> are included.
    /// </param>
    /// <param name="ct">Cancellation token to abort the operation cooperatively.</param>
    /// <remarks>
    /// For each bootstrapper, the orchestrator checks <see cref="BootstrapHistory"/> to determine
    /// whether it has already been executed for the selected profile. If not, it runs the
    /// bootstrapper, records the completion, and proceeds to the next one.
    /// </remarks>
    public async Task RunAsync(string profile = "default", CancellationToken ct = default)
    {
        // Start a transaction to keep the bootstrap sequence consistent and atomic.
        await using var tx = await db.Database.BeginTransactionAsync(ct);

        // Select bootstrappers matching the profile (or "default") and impose a deterministic order.
        var toRun = bootstrappers
            .Where(b => b.Profile == profile || b.Profile == "default")
            .OrderBy(b => b.Name)
            .ToList();

        logger.LogInformation("Bootstrap profile '{Profile}' → {Count} bootstrappers to consider.", profile, toRun.Count);

        foreach (var b in toRun)
        {
            // Idempotency check: has this bootstrapper already run for this profile?
            var already = await db.BootstrapHistory
                .AnyAsync(h => h.BootstrapperName == b.Name && h.Profile == profile, ct);

            if (already)
            {
                logger.LogInformation("↷ Skipping '{Name}' (already executed for profile '{Profile}').", b.Name, profile);
                continue;
            }

            // Execute and measure elapsed time for visibility.
            logger.LogInformation("▶ Running bootstrapper '{Name}' (profile '{Profile}')...", b.Name, profile);
            var sw = Stopwatch.StartNew();

            await b.BootstrapAsync(ct);

            sw.Stop();
            logger.LogInformation("✔ Finished '{Name}' in {Elapsed}.", b.Name, sw.Elapsed);

            // Record successful execution to prevent future re-runs for this profile.
            db.BootstrapHistory.Add(new BootstrapHistory { BootstrapperName = b.Name, Profile = profile });
            await db.SaveChangesAsync(ct);
        }

        // Commit the whole batch if everything ran successfully.
        await tx.CommitAsync(ct);
        logger.LogInformation("All bootstrappers completed for profile '{Profile}'.", profile);
    }
}