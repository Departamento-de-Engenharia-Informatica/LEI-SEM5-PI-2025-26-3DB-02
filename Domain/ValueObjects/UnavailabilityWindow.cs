using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.Enums;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{

    /// <summary>
    /// Represents a period of unavailability for a resource or staff member.
    /// - Immutable once created
    /// - No identity (compared by value)
    /// - Validates that the end datetime is after the start datetime
    /// - Stores the type of unavailability (maintenance, leave, contract limit, etc.)
    /// </summary>
    public sealed class UnavailabilityWindow : ValueObject
    {
        /// <summary>
        /// Start of the unavailability period.
        /// </summary>
        public DateTime Start { get; }

        /// <summary>
        /// End of the unavailability period.
        /// </summary>
        public DateTime End { get; }

        /// <summary>
        /// Reason for unavailability (textual explanation).
        /// </summary>
        public string Reason { get; }
        
        /// <summary>
        /// Kind of unavailability (enum).
        /// </summary>
        public UnavailabilityKind Kind { get; }

        /// <summary>
        /// Creates a new UnavailabilityWindow.
        /// </summary>
        /// <param name="start">Start datetime of the unavailability period.</param>
        /// <param name="end">End datetime of the unavailability period. Must be later than start.</param>
        /// <param name="reason">Reason for unavailability. Must not be null or empty.</param>
        /// <param name="kind">Kind of unavailability (MAINTENANCE, LEAVE, etc.)</param>
        /// <exception cref="ArgumentException">Thrown if end <= start or reason is null/empty.</exception>
        public UnavailabilityWindow(DateTime start, DateTime end, string reason, UnavailabilityKind kind)
        {
            if (end <= start)
                throw new ArgumentException("End datetime must be later than start datetime.", nameof(end));

            if (string.IsNullOrWhiteSpace(reason))
                throw new ArgumentException("Reason is required.", nameof(reason));

            Start = start;
            End = end;
            Reason = reason.Trim();
            Kind = kind;
        }

        /// <summary>
        /// Defines the components that determine equality.
        /// Two UnavailabilityWindow objects are equal if Start, End, Reason, and Kind match.
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return Start;
            yield return End;
            yield return Reason.ToLowerInvariant();
            yield return Kind;
        }

        /// <summary>
        /// Returns a string representation of the unavailability window.
        /// </summary>
        public override string ToString()
        {
            return $"{Start:u} - {End:u} : {Reason} ({Kind})";
        }
    }


}