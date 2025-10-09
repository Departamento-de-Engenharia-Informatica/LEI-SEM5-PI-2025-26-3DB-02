using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{

    /// <summary>
    /// Represents a work shift with start and end times, optionally recurring.
    /// - Immutable once created
    /// - No identity (compared by value)
    /// - Validates that the end datetime is after the start datetime
    /// </summary>
    public sealed class Shift : ValueObject
    {
        /// <summary>
        /// Start datetime of the shift.
        /// </summary>
        public DateTime ShiftStart { get; }

        /// <summary>
        /// End datetime of the shift.
        /// </summary>
        public DateTime ShiftEnd { get; }

        /// <summary>
        /// Optional datetime until which the recurrence applies. Can be null.
        /// </summary>
        public DateTime? Until { get; }

        /// <summary>
        /// Recurrence type of the shift.
        /// </summary>
        public Recurrence Recurrence { get; }

        /// <summary>
        /// Creates a new Shift value object.
        /// </summary>
        /// <param name="shiftStart">Start datetime of the shift.</param>
        /// <param name="shiftEnd">End datetime of the shift. Must be after shiftStart.</param>
        /// <param name="recurrence">Recurrence type (NONE, WEEKLY).</param>
        /// <param name="until">Optional datetime until which the recurrence applies. Can be null.</param>
        /// <exception cref="ArgumentException">Thrown if end <= start.</exception>
        public Shift(DateTime shiftStart, DateTime shiftEnd, Recurrence recurrence = Recurrence.None, DateTime? until = null)
        {
            if (shiftEnd <= shiftStart)
                throw new ArgumentException("Shift end datetime must be after shift start datetime.", nameof(shiftEnd));

            if (until.HasValue && until.Value <= shiftStart)
                throw new ArgumentException("Until datetime must be after shift start datetime.", nameof(until));

            ShiftStart = shiftStart;
            ShiftEnd = shiftEnd;
            Recurrence = recurrence;
            Until = until;
        }

        /// <summary>
        /// Defines the components that determine equality.
        /// Two Shift objects are equal if start, end, recurrence, and until match.
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return ShiftStart;
            yield return ShiftEnd;
            yield return Recurrence;
            yield return Until;
        }

        /// <summary>
        /// Returns a string representation of the shift.
        /// </summary>
        public override string ToString()
        {
            var untilStr = Until.HasValue ? Until.Value.ToString("u") : "N/A";
            return $"Shift: {ShiftStart:u} - {ShiftEnd:u}, Recurrence: {Recurrence}, Until: {untilStr}";
        }
    }
}