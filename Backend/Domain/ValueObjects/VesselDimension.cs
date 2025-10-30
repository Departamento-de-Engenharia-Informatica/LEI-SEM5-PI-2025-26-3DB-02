using APBA_PortManagementAPI.Backend.Domain.Shared;
using Newtonsoft.Json;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents the physical dimensions of a vessel.
    /// - Value Object (immutable, equality by value)
    /// - Defined by length, width, and height (in meters)
    /// </summary>
    public sealed class VesselDimension : IValueObject, IEquatable<VesselDimension>
    {
        /// <summary>
        /// Vessel length in meters.
        /// </summary>
        public float Length { get; }

        /// <summary>
        /// Vessel width (beam) in meters.
        /// </summary>
        public float Width { get; }

        /// <summary>
        /// Vessel height (draft) in meters.
        /// </summary>
        public float Height { get; }

        /// <summary>
        /// Creates a new VesselDimension with validation.
        /// </summary>
        /// <param name="length">Vessel length in meters (must be &gt; 0).</param>
        /// <param name="width">Vessel width in meters (must be &gt; 0).</param>
        /// <param name="height">Vessel height in meters (must be &gt; 0).</param>
        /// <exception cref="ArgumentException">Thrown if any value is non-positive.</exception>
        [JsonConstructor]
        public VesselDimension(float length, float width, float height)
        {
            if (length <= 0) throw new ArgumentException("Length must be positive.", nameof(length));
            if (width <= 0) throw new ArgumentException("Width must be positive.", nameof(width));
            if (height <= 0) throw new ArgumentException("Height must be positive.", nameof(height));

            Length = length;
            Width = width;
            Height = height;
        }

        /// <summary>
        /// Factory method for easier creation.
        /// </summary>
        public static VesselDimension Create(float length, float width, float height)
            => new(length, width, height);

        /// <summary>
        /// Defines the components used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return Length;
            yield return Width;
            yield return Height;
        }

        /// <summary>
        /// Compares this instance with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            return other is VesselDimension o && Equals(o);
        }

        /// <summary>
        /// Checks equality with another VesselDimension instance.
        /// </summary>
        public bool Equals(VesselDimension? other)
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
        /// Standard equality comparison override.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Returns a hash code based on all equality components.
        /// </summary>
        public override int GetHashCode() =>
            GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(VesselDimension? left, VesselDimension? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(VesselDimension? left, VesselDimension? right) => !Equals(left, right);

        /// <summary>
        /// Returns a human-readable representation of the vessel’s dimensions.
        /// Format: "{Length}m x {Width}m x {Height}m".
        /// </summary>
        public override string ToString() => $"{Length}m x {Width}m x {Height}m";
    }
}