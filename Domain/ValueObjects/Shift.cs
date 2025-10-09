using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents a work shift, optionally recurring over time.
    /// - Value Object (immutable, equality by value)
    /// - Supports recurrence and optional end date
    /// </summary>
    public sealed class Shift : IValueObject, IEquatable<Shift>
    {
        /// <summary>
        /// Date and time when the shift starts.
        /// </summary>
        private DateTime ShiftStart { get; }

        /// <summary>
        /// Date and time when the shift ends.
        /// </summary>
        private DateTime ShiftEnd { get; }

        /// <summary>
        /// Optional date until which the shift recurs.
        /// </summary>
        private DateTime? Until { get; }

        /// <summary>
        /// Type of recurrence (e.g., None, Daily, Weekly, Monthly).
        /// </summary>
        private Recurrence Recurrence { get; }

        /// <summary>
        /// Creates a new Shift instance with validation.
        /// </summary>
        /// <param name="shiftStart">Start date and time of the shift.</param>
        /// <param name="shiftEnd">End date and time of the shift (must be after start).</param>
        /// <param name="recurrence">Recurrence pattern (default: None).</param>
        /// <param name="until">Optional end date for the recurrence.</param>
        /// <exception cref="ArgumentException">Thrown if dates are invalid.</exception>
        public Shift(DateTime shiftStart, DateTime shiftEnd, Recurrence recurrence = Recurrence.None, DateTime? until = null)
        {
            if (shiftEnd <= shiftStart)
                throw new ArgumentException("Shift end must be after shift start.", nameof(shiftEnd));

            if (until.HasValue && until.Value <= shiftStart)
                throw new ArgumentException("Until must be after shift start.", nameof(until));

            ShiftStart = shiftStart;
            ShiftEnd = shiftEnd;
            Recurrence = recurrence;
            Until = until;
        }

        /// <summary>
        /// Defines the components used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return ShiftStart;
            yield return ShiftEnd;
            yield return Recurrence;
            yield return Until;
        }

        /// <summary>
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            if (other is not Shift o) return false;
            return Equals(o);
        }

        /// <summary>
        /// Checks equality with another Shift instance.
        /// </summary>
        public bool Equals(Shift? other)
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
        /// Returns a hash code based on equality components.
        /// </summary>
        public override int GetHashCode() =>
            GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(Shift? left, Shift? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(Shift? left, Shift? right) => !Equals(left, right);

        /// <summary>
        /// Returns a readable summary of the shift details.
        /// </summary>
        public override string ToString()
        {
            var untilStr = Until.HasValue ? Until.Value.ToString("u") : "N/A";
            return $"Shift: {ShiftStart:u} - {ShiftEnd:u}, Recurrence: {Recurrence}, Until: {untilStr}";
        }
    }
}