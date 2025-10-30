using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers
{
    /// <summary>
    /// Represents the 3D position of a container within a vessel or yard.
    /// - Value Object (immutable, equality by value)
    /// - Defined by three coordinates: Row, Bay, and Tier
    /// </summary>
    public sealed class ContainerSpaceStruct : IValueObject, IEquatable<ContainerSpaceStruct>
    {
        /// <summary>
        /// Row position (horizontal, port to starboard).
        /// </summary>
        public float Row { get; }

        /// <summary>
        /// Bay position (longitudinal, bow to stern).
        /// </summary>
        public float Bay { get; }

        /// <summary>
        /// Tier position (vertical stack level).
        /// </summary>
        public float Tier { get; }

        /// <summary>
        /// Creates a new container position with validation.
        /// </summary>
        /// <param name="row">Row coordinate (must be >= 0).</param>
        /// <param name="bay">Bay coordinate (must be >= 0).</param>
        /// <param name="tier">Tier coordinate (must be >= 0).</param>
        /// <exception cref="ArgumentException">Thrown if any coordinate is negative.</exception>
        public ContainerSpaceStruct(float row, float bay, float tier)
        {
            if (row < 0) throw new ArgumentException("Row must be >= 0.", nameof(row));
            if (bay < 0) throw new ArgumentException("Bay must be >= 0.", nameof(bay));
            if (tier < 0) throw new ArgumentException("Tier must be >= 0.", nameof(tier));

            Row = row;
            Bay = bay;
            Tier = tier;
        }

        /// <summary>
        /// Initializes a new instance of the <see cref="ContainerSpaceStruct"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private ContainerSpaceStruct() : base() { }
        
        /// <summary>
        /// Factory method for creating a container position.
        /// </summary>
        public static ContainerSpaceStruct Create(float row, float bay, float tier) =>
            new(row, bay, tier);

        /// <summary>
        /// Defines the values used for equality.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return Row;
            yield return Bay;
            yield return Tier;
        }

        /// <summary>
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            return other is ContainerSpaceStruct o && Equals(o);
        }

        /// <summary>
        /// Checks equality with another ContainerSpaceStruct.
        /// </summary>
        public bool Equals(ContainerSpaceStruct? other)
        {
            if (other is null) return false;

            using var thisValues = GetEqualityComponents().GetEnumerator();
            using var otherValues = other.GetEqualityComponents().GetEnumerator();

            while (thisValues.MoveNext() && otherValues.MoveNext())
            {
                var x = thisValues.Current;
                var y = otherValues.Current;

                if (x is null ^ y is null) return false;
                if (x is not null && !x.Equals(y)) return false;
            }

            return !thisValues.MoveNext() && !otherValues.MoveNext();
        }

        /// <summary>
        /// Compares this instance with another object.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Gets a hash code based on equality components.
        /// </summary>
        public override int GetHashCode() =>
            GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator.
        /// </summary>
        public static bool operator ==(ContainerSpaceStruct? left, ContainerSpaceStruct? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator.
        /// </summary>
        public static bool operator !=(ContainerSpaceStruct? left, ContainerSpaceStruct? right) => !Equals(left, right);

        /// <summary>
        /// Returns a readable string with the container position.
        /// </summary>
        public override string ToString() => $"Row={Row}, Bay={Bay}, Tier={Tier}";
    }
}