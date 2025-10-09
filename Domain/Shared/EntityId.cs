namespace APBA_PortManagementAPI.Domain.Shared
{
    /// <summary>
    /// Base class for entity IDs.
    /// </summary>
    public abstract class EntityId : IEquatable<EntityId>, IComparable<EntityId>
    {
        /// <summary>
        /// Internal value.
        /// </summary>
        protected object ObjValue { get; }

        /// <summary>
        /// Returns the ID value as a string.
        /// </summary>
        public string Value
        {
            get
            {
                if (ObjValue.GetType() == typeof(string))
                    return (string)ObjValue;
                return AsString();
            }
        }
        
        protected EntityId() { }

        /// <summary>
        /// Constructor that accepts either a raw value (Guid, int, etc.) or a string.
        /// </summary>
        protected EntityId(object value)
        {
            if (value == null) throw new ArgumentNullException(nameof(value));

            // If the provided value is a string, convert it using the subclass implementation.
            if (value.GetType() == typeof(string))
                ObjValue = CreateFromString((string)value);
            else
                ObjValue = value;
        }

        /// <summary>
        /// Converts a string representation into the internal object value.
        /// </summary>
        protected abstract object CreateFromString(string text);

        /// <summary>
        /// Converts the internal object value into a string representation.
        /// </summary>
        public abstract string AsString();

        /// <summary>
        /// Standard equality override (compares two IDs by their type and value).
        /// </summary>
        public override bool Equals(object obj)
        {
            if (ReferenceEquals(null, obj)) return false;
            return obj is EntityId other && Equals(other);
        }

        /// <summary>
        /// Equality comparison for two EntityId instances.
        /// </summary>
        public bool Equals(EntityId other)
        {
            if (other == null) return false;
            if (GetType() != other.GetType()) return false;
            return Value == other.Value;
        }

        /// <summary>
        /// Comparison method (alphabetical / numeric depending on value type).
        /// </summary>
        public int CompareTo(EntityId other)
        {
            if (other == null) return -1;
            return Value.CompareTo(other.Value);
        }

        /// <summary>
        /// Hash code based on the string value.
        /// </summary>
        public override int GetHashCode()
        {
            return Value.GetHashCode();
        }

        /// <summary>
        /// Equality operator (==) overload.
        /// </summary>
        public static bool operator ==(EntityId obj1, EntityId obj2)
        {
            if (Equals(obj1, null))
            {
                if (Equals(obj2, null))
                    return true;
                return false;
            }

            return obj1.Equals(obj2);
        }

        /// <summary>
        /// Inequality operator (!=) overload.
        /// </summary>
        public static bool operator !=(EntityId x, EntityId y)
        {
            return !(x == y);
        }

        /// <summary>
        /// String representation of the ID.
        /// </summary>
        public override string ToString() => Value;
    }
}