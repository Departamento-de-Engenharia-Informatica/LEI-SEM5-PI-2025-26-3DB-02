namespace APBA_PortManagementAPI.Backend.Domain.Shared
{
    /// <summary>
    /// Defines the contract for Aggregate Roots in Domain-Driven Design (DDD).
    /// - Must expose its identity.
    /// - Can record and expose domain events raised during its lifecycle.
    /// </summary>
    /// <typeparam name="TId">The type of the aggregate's identifier (must extend <see cref="EntityId"/>).</typeparam>
    public interface IAggregateRoot<TId> where TId : EntityId
    {
        /// <summary>
        /// Gets the unique identifier of the aggregate.
        /// </summary>
        TId Id { get; }
    }
}