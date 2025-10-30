namespace APBA_PortManagementAPI.Backend.Bootstrap.Shared
{
    /// <summary>
    /// Contract for modular, idempotent data bootstrappers.
    /// </summary>
    /// <remarks>
    /// Each implementation should insert or update baseline data safely
    /// and can be executed multiple times without side effects.
    /// </remarks>
    public interface IDataBootstrapper
    {
        /// <summary>
        /// Unique name for this bootstrapper (e.g., "v1.0_VesselBootstrap").
        /// Used to record execution in <see cref="BootstrapHistory"/>.
        /// </summary>
        string Name { get; }

        /// <summary>
        /// Optional execution profile (e.g., "dev", "demo", "prod").
        /// Orchestrators can filter bootstrappers by this value.
        /// </summary>
        string Profile { get; }

        /// <summary>
        /// Runs the bootstrap routine. Must be idempotent.
        /// </summary>
        /// <param name="ct">Cancellation token.</param>
        Task BootstrapAsync(CancellationToken ct = default);
    }
}