namespace APBA_PortManagementAPI.Domain.Shared
{
    /// <summary>
    /// Base class for Value Objects in DDD.
    /// - Value Objects have **no identity** (no ID property).
    /// - They are **immutable** (values are set once, in the constructor).
    /// - Two Value Objects are **equal if all their property values are equal**.
    /// </summary>
    public abstract class ValueObject : IEquatable<ValueObject>
    {
        /// <summary>
        /// Each Value Object must define which properties (atomic values) are used for equality.
        /// This ensures equality is based on the **values** of the object, not on reference.
        /// </summary>
        protected abstract IEnumerable<object?> GetEqualityComponents();

        /// <summary>
        /// Standard Equals override (compares with another object).
        /// If the object is not a ValueObject, returns false.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as ValueObject);

        /// <summary>
        /// Compares this Value Object with another Value Object of the same type.
        /// Equality is based on comparing all the components returned by GetEqualityComponents().
        /// </summary>
        public bool Equals(ValueObject? other)
        {
            // Must be same type and not null
            if (other is null || other.GetType() != GetType())
                return false;

            // Compare each component one by one
            using var thisValues = GetEqualityComponents().GetEnumerator();
            using var otherValues = other.GetEqualityComponents().GetEnumerator();

            while (thisValues.MoveNext() && otherValues.MoveNext())
            {
                var x = thisValues.Current;
                var y = otherValues.Current;

                // One is null and the other is not
                if (x is null ^ y is null) return false;

                // Both not null and not equal
                if (x is not null && !x.Equals(y)) return false;
            }

            // Both enumerations should finish at the same time
            return !thisValues.MoveNext() && !otherValues.MoveNext();
        }

        /// <summary>
        /// Computes a hash code based on the same components used for equality.
        /// Ensures that two Value Objects that are equal will have the same hash code.
        /// </summary>
        public override int GetHashCode()
            => GetEqualityComponents()
                .Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==) overload — uses the Equals logic.
        /// </summary>
        public static bool operator ==(ValueObject? left, ValueObject? right)
            => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=) overload — uses the Equals logic.
        /// </summary>
        public static bool operator !=(ValueObject? left, ValueObject? right)
            => !Equals(left, right);
    }
}