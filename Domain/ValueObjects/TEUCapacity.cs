using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents the container capacity of a vessel or storage area in TEUs (Twenty-foot Equivalent Units).
    /// - Immutable after creation.
    /// - Equality based on Capacity.
    /// </summary>
    public sealed class TEUCapacity : ValueObject
    {
        /// <summary>
        /// Maximum capacity in TEUs.
        /// </summary>
        public float Capacity { get; }

        /// <summary>
        /// Protected constructor for ORM / serialization.
        /// </summary>
        protected TEUCapacity() { }

        /// <summary>
        /// Creates a new TEUCapacity with validation.
        /// </summary>
        /// <param name="capacity">The total capacity in TEUs (must be > 0).</param>
        public TEUCapacity(float capacity)
        {
            if (capacity <= 0)
                throw new ArgumentException("Capacity must be positive.", nameof(capacity));

            Capacity = capacity;
        }

        /// <summary>
        /// Factory method for easier creation.
        /// </summary>
        public static TEUCapacity Create(float capacity) => new(capacity);

        /// <summary>
        /// Returns the approximate physical volume (in cubic meters) of the capacity.
        /// Based on standard TEU volume ≈ 38.5 m³.
        /// </summary>
        public double ToCubicMeters() => Capacity * 38.5;

        /// <summary>
        /// Returns a detailed string describing both TEU and volume equivalent.
        /// Useful for logging, debugging, or display.
        /// </summary>
        public string ToDetailedInfo()
        {
            return $"{Capacity} TEU (~{ToCubicMeters():N2} m³)";
        }

        /// <summary>
        /// Defines equality based on Capacity.
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return Capacity;
        }

        /// <summary>
        /// Returns a readable string representation.
        /// </summary>
        public override string ToString() => $"{Capacity} TEU";
    }
}