using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents the container capacity of a vessel or storage area in TEUs.
    /// - Value Object (immutable, equality by value)
    /// - Converts easily between TEUs and cubic meters
    /// </summary>
    public sealed class TeuCapacity : IValueObject, IEquatable<TeuCapacity>
    {
        /// <summary>
        /// Maximum capacity in TEUs.
        /// </summary>
        public float Capacity { get; }

        /// <summary>
        /// Creates a new TEUCapacity with validation.
        /// </summary>
        /// <param name="capacity">Total capacity in TEUs (must be &gt; 0).</param>
        /// <exception cref="ArgumentException">Thrown if capacity is not positive.</exception>
        [JsonConstructor]
        public TeuCapacity(float capacity)
        {
            if (capacity <= 0)
                throw new ArgumentException("Capacity must be positive.", nameof(capacity));

            Capacity = capacity;
        }

        /// <summary>
        /// Factory method for easier creation.
        /// </summary>
        public static TeuCapacity Create(float capacity) => new(capacity);

        /// <summary>
        /// Converts the TEU capacity to cubic meters (1 TEU ≈ 38.5 m³).
        /// </summary>
        private double ToCubicMeters() => Capacity * 38.5;

        /// <summary>
        /// Returns a detailed string showing capacity in TEUs and cubic meters.
        /// </summary>
        public string ToDetailedInfo() => $"{Capacity} TEU (~{ToCubicMeters():N2} m³)";

        /// <summary>
        /// Defines the values used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return Capacity;
        }

        /// <summary>
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            return other is TeuCapacity o && Equals(o);
        }

        /// <summary>
        /// Checks equality with another TEUCapacity instance.
        /// </summary>
        public bool Equals(TeuCapacity? other)
        {
            return other is not null && Capacity.Equals(other.Capacity);
        }

        /// <summary>
        /// Compares this instance with another object.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Returns a hash code based on Capacity.
        /// </summary>
        public override int GetHashCode() => Capacity.GetHashCode();

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(TeuCapacity? left, TeuCapacity? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(TeuCapacity? left, TeuCapacity? right) => !Equals(left, right);

        /// <summary>
        /// Returns a simple text with the capacity in TEUs.
        /// </summary>
        public override string ToString() => $"{Capacity} TEU";
    }
}