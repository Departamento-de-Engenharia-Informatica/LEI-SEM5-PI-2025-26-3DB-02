using APBA_PortManagementAPI.Domain.Enums;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Data Transfer Object (DTO) for the UnavailabilityWindow value object.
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
        public string Reason { get; set; }

        /// <summary>
        /// Type of unavailability (e.g., Maintenance, Weather, Schedule).
        /// </summary>
        public UnavailabilityKind Kind { get; set; }

        
        /// Private constructor for EF Core
        public UnavailabilityWindowDto() : base() { }
        
        /// <summary>
        /// Initializes a new instance of the <see cref="UnavailabilityWindowDto"/> class.
        /// </summary>
        /// <param name="start"></param>
        /// <param name="end"></param>
        /// <param name="reason"></param>
        /// <param name="kind"></param>
        public UnavailabilityWindowDto(DateTime start, DateTime end, string reason, UnavailabilityKind kind)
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
        {
            return new UnavailabilityWindow(Start, End, Reason, Kind);
        }

        /// <summary>
        /// Creates a DTO from a domain value object.
        /// </summary>
        public static UnavailabilityWindowDto FromValueObject(UnavailabilityWindow window)
        {
            ArgumentNullException.ThrowIfNull(window);

            // Use reflection or a public accessor if available
            // Since UnavailabilityWindow has private props, use ToString() parsing fallback if needed
            // Ideally, add public getters in your VO for Start/End/Reason/Kind.

            return new UnavailabilityWindowDto(
                GetPrivateValue<DateTime>(window, "Start"),
                GetPrivateValue<DateTime>(window, "End"),
                GetPrivateValue<string>(window, "Reason"),
                GetPrivateValue<UnavailabilityKind>(window, "Kind")
            );
        }

        /// <summary>
        /// Helper method to read private properties via reflection.
        /// </summary>
        private static T GetPrivateValue<T>(object obj, string propertyName)
        {
            var prop = obj.GetType().GetProperty(propertyName, System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance);
            if (prop == null)
                throw new InvalidOperationException($"Property '{propertyName}' not found on type '{obj.GetType().Name}'.");
            return (T)prop.GetValue(obj)!;
        }
    }
}
