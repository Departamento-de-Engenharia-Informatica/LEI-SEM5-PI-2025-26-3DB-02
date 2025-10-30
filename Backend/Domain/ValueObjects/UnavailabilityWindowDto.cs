using APBA_PortManagementAPI.Backend.Domain.Enums;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Data Transfer Object (DTO) for the <see cref="UnavailabilityWindow"/> value object.
    /// Used to transfer unavailability data between layers.
    /// </summary>
    public class UnavailabilityWindowDto
    {
        /// <summary>
        /// Start date and time (UTC) of the unavailability.
        /// </summary>
        public DateTime Start { get; set; }

        /// <summary>
        /// End date and time (UTC) of the unavailability.
        /// </summary>
        public DateTime End { get; set; }

        /// <summary>
        /// Description or reason for the unavailability.
        /// </summary>
        public string Reason { get; set; } = string.Empty;

        /// <summary>
        /// Type of unavailability (e.g., Maintenance, Weather, Schedule).
        /// Optional: defaults to <see cref="UnavailabilityKind.Other"/>.
        /// </summary>
        public UnavailabilityKind Kind { get; set; } = UnavailabilityKind.Other;

        /// <summary>
        /// Parameterless constructor for EF Core or serialization.
        /// </summary>
        public UnavailabilityWindowDto() { }

        /// <summary>
        /// Initializes a new instance of the <see cref="UnavailabilityWindowDto"/> class.
        /// </summary>
        public UnavailabilityWindowDto(DateTime start, DateTime end, string reason, UnavailabilityKind kind = UnavailabilityKind.Other)
        {
            Start = start;
            End = end;
            Reason = reason;
            Kind = kind;
        }

        /// <summary>
        /// Converts this DTO into a domain value object.
        /// </summary>
        public UnavailabilityWindow ToValueObject()
            => new UnavailabilityWindow(Start, End, Reason, Kind);

        /// <summary>
        /// Creates a DTO from a domain value object.
        /// </summary>
        public static UnavailabilityWindowDto FromValueObject(UnavailabilityWindow window)
        {
            ArgumentNullException.ThrowIfNull(window);

            return new UnavailabilityWindowDto(
                window.Start,
                window.End,
                window.Reason,
                window.Kind
            );
        }
    }
}
