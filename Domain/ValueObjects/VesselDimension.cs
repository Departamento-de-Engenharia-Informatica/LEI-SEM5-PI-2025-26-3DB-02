using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents the physical dimensions of a vessel as a Value Object.
    /// - Immutable after creation.
    /// - Equality based on all three properties (length, width, height).
    /// </summary>
    public sealed class VesselDimension : ValueObject
    {
        /// <summary>
        /// Vessel length (in meters).
        /// </summary>
        public float Length { get; }

        /// <summary>
        /// Vessel width / beam (in meters).
        /// </summary>
        public float Width { get; }

        /// <summary>
        /// Vessel height / draft (in meters).
        /// </summary>
        public float Height { get; }

        /// <summary>
        /// Protected constructor for ORM / serialization.
        /// </summary>
        protected VesselDimension() { }

        /// <summary>
        /// Creates a new VesselDimension with validation.
        /// </summary>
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
        /// Defines equality based on length, width, and height.
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return Length;
            yield return Width;
            yield return Height;
        }

        /// <summary>
        /// Returns a human-readable representation.
        /// </summary>
        public override string ToString() => $"{Length}m x {Width}m x {Height}m";
    }
}
