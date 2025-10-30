namespace APBA_PortManagementAPI.Backend.Domain.Shared
{
    /// <summary>
    /// Base class for entities in DDD.
    /// - Entities have a unique identity (ID)
    /// - Equality is based on identity and type
    /// - Transient entities (without ID) are not considered equal
    /// </summary>
    /// <typeparam name="TId">Type of the entity identifier (must extend EntityId)</typeparam>
    public abstract class Entity<TId> : IEquatable<Entity<TId>> where TId : EntityId
    {
        /// <summary>
        /// Unique identifier of the entity.
        /// </summary>
        public TId Id { get; }

        ///  Protected constructor that requires an ID.
        ///  Ensures that every entity has a valid identifier when created manually in the domain code.
        protected Entity(TId id)
        {
            // Throws ArgumentNullException if id is null (defensive programming).
            Id = id ?? throw new ArgumentNullException(nameof(id));
        }

        protected Entity() { }

        /// <summary>
        /// Returns true if the entity does not have an ID assigned yet.
        /// </summary>
        private bool IsTransient()
            => Id == null;

        /// <summary>
        /// Standard equality override (compares entities by ID and type).
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as Entity<TId>);

        /// <summary>
        /// Equality logic for entities.
        /// </summary>
        public bool Equals(Entity<TId>? other)
        {
            if (other is null) return false;
            if (ReferenceEquals(this, other)) return true;
            if (GetType() != other.GetType()) return false;

            // Two transient entities are never considered equal
            if (IsTransient() || other.IsTransient()) return false;

            return Id == other.Id;
        }

        /// <summary>
        /// Hash code based on the entity type and ID.
        /// </summary>
        public override int GetHashCode()
            => IsTransient() ? base.GetHashCode() : HashCode.Combine(GetType(), Id);

        /// <summary>
        /// Equality operator (==) overload.
        /// </summary>
        public static bool operator ==(Entity<TId> left, Entity<TId> right)
            => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=) overload.
        /// </summary>
        public static bool operator !=(Entity<TId> left, Entity<TId> right)
            => !Equals(left, right);

        /// <summary>
        /// Returns a human-readable representation of the entity.
        /// </summary>
        public override string ToString() => $"{GetType().Name} [{Id}]";
    }
}