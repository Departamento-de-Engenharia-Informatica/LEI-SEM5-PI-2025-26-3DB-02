namespace APBA_PortManagementAPI.Domain.Shared
{
    /// <summary>
    /// Base class for Aggregate Roots in DDD.
    /// - Inherits from Entity
    /// - Can hold domain events (optional feature)
    /// </summary>
    /// <typeparam name="TId">Identity type (must extend EntityId)</typeparam>
    public abstract class AggregateRoot<TId> : Entity<TId> where TId : EntityId
    {
        /// Internal list of domain events raised by this aggregate.
        /// These events can be collected during the aggregate's lifecycle
        /// and later dispatched to notify other parts of the system.
        private readonly List<object> _domainEvents = new();

        /// Protected parameterless constructor.
        /// Again, needed by ORMs for entity/aggregate materialization.
        protected AggregateRoot()
        {
        }

        /// Protected constructor that requires an ID.
        /// Calls the base Entity constructor to ensure the aggregate root is properly identified.
        protected AggregateRoot(TId id) : base(id)
        {
        }

        /// <summary>
        /// Domain events raised by this aggregate.
        /// These are typically collected during the lifetime of the aggregate
        /// and later dispatched by the infrastructure layer.
        /// </summary>
        public IReadOnlyCollection<object> DomainEvents => _domainEvents.AsReadOnly();

        /// <summary>
        /// Record/queue a new domain event.
        /// </summary>
        protected void AddDomainEvent(object @event) => _domainEvents.Add(@event);

        /// <summary>
        /// Clear all domain events after they have been dispatched.
        /// </summary>
        public void ClearDomainEvents() => _domainEvents.Clear();
    }
}