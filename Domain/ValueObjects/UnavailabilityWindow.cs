using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.Enums;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents a time window during which a resource is unavailable.
    /// - Value Object (immutable, equality by value)
    /// - Includes start and end time, reason, and unavailability type
    /// </summary>
    public sealed class UnavailabilityWindow : IValueObject, IEquatable<UnavailabilityWindow>
    {
        /// <summary>
        /// Start date and time of the unavailability.
        /// </summary>
        private DateTime Start { get; }

        /// <summary>
        /// End date and time of the unavailability.
        /// </summary>
        private DateTime End { get; }

        /// <summary>
        /// Description or reason for the unavailability.
        /// </summary>
        private string Reason { get; }

        /// <summary>
        /// Type of unavailability (e.g., Maintenance, Weather, Schedule).
        /// </summary>
        private UnavailabilityKind Kind { get; }

        /// <summary>
        /// Creates a new unavailability window with validation.
        /// </summary>
        /// <param name="start">Start date and time.</param>
        /// <param name="end">End date and time (must be after start).</param>
        /// <param name="reason">Reason for unavailability (required).</param>
        /// <param name="kind">Type of unavailability.</param>
        /// <exception cref="ArgumentException">Thrown if parameters are invalid.</exception>
        public UnavailabilityWindow(DateTime start, DateTime end, string reason, UnavailabilityKind kind)
        {
            if (end <= start)
                throw new ArgumentException("End must be after start.", nameof(end));

            if (string.IsNullOrWhiteSpace(reason))
                throw new ArgumentException("Reason is required.", nameof(reason));

            Start = start;
            End = end;
            Reason = reason.Trim();
            Kind = kind;
        }

        /// <summary>
        /// Defines the components used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return Start;
            yield return End;
            yield return Reason.ToLowerInvariant();
            yield return Kind;
        }

        /// <summary>
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            if (other is not UnavailabilityWindow o) return false;
            return Equals(o);
        }

        /// <summary>
        /// Checks equality with another UnavailabilityWindow instance.
        /// </summary>
        public bool Equals(UnavailabilityWindow? other)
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
        /// Returns a hash code based on all equality components.
        /// </summary>
        public override int GetHashCode() =>
            GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(UnavailabilityWindow? left, UnavailabilityWindow? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(UnavailabilityWindow? left, UnavailabilityWindow? right) => !Equals(left, right);

        /// <summary>
        /// Returns a readable summary of the unavailability window.
        /// Format: "Start - End : Reason (Kind)".
        /// </summary>
        public override string ToString() => $"{Start:u} - {End:u} : {Reason} ({Kind})";
    }
}
