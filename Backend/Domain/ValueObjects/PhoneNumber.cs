using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents a phone number as a Value Object.
    /// - Immutable after creation
    /// - Validated using a simple international phone number pattern
    /// </summary>
    public sealed partial class PhoneNumber : IValueObject, IEquatable<PhoneNumber>
    {
        /// <summary>
        /// Regular expression for validating phone numbers.
        /// Allows optional '+' and 9–15 digits.
        /// </summary>
        private static readonly Regex ValidPhoneRegex = MyRegex();

        /// <summary>
        /// Phone number string value.
        /// </summary>
        public string Number { get; }

        /// <summary>
        /// Creates a new phone number with validation.
        /// </summary>
        /// <param name="number">Phone number in international format (e.g., "+351912345678").</param>
        /// <exception cref="ArgumentException">Thrown if the number is null, empty, or invalid.</exception>
        private PhoneNumber(string number)
        {
            if (string.IsNullOrWhiteSpace(number))
                throw new ArgumentException("Phone number is required.", nameof(number));

            number = number.Trim();

            if (!ValidPhoneRegex.IsMatch(number))
                throw new ArgumentException($"Invalid phone number format: {number}", nameof(number));

            Number = number;
        }

        /// <summary>
        /// Factory method for easier creation.
        /// </summary>
        public static PhoneNumber Create(string number) => new(number);

        /// <summary>
        /// Defines the components used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return Number;
        }

        /// <summary>
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            return other is PhoneNumber o && Equals(o);
        }

        /// <summary>
        /// Checks equality with another PhoneNumber instance.
        /// </summary>
        public bool Equals(PhoneNumber? other)
        {
            return other is not null && string.Equals(Number, other.Number, StringComparison.Ordinal);
        }

        /// <summary>
        /// Compares this instance with another object.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Returns a hash code based on the phone number.
        /// </summary>
        public override int GetHashCode() => Number.GetHashCode(StringComparison.Ordinal);

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(PhoneNumber? left, PhoneNumber? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(PhoneNumber? left, PhoneNumber? right) => !Equals(left, right);

        /// <summary>
        /// Returns the phone number as a string.
        /// </summary>
        public override string ToString() => Number;
        
        /// <summary>
        /// Compiled regular expression used to validate international phone numbers.
        /// </summary>
        /// <remarks>
        /// Pattern explanation:
        /// - <c>^\+?</c> → optional leading '+' for international format  
        /// - <c>\d{9,15}</c> → 9 to 15 digits (no spaces or separators allowed)  
        /// - <c>$</c> → end of string  
        ///
        /// This pattern matches plain numeric phone numbers such as:
        /// <list type="bullet">
        ///   <item><description><c>912345678</c> (national)</description></item>
        ///   <item><description><c>+351912345678</c> (international)</description></item>
        /// </list>
        ///
        /// The regex is compiled for performance using <see cref="RegexOptions.Compiled"/>.
        /// </remarks>
        /// <returns>A compiled regex for validating international numeric phone numbers.</returns>
        [GeneratedRegex(@"^\+?\d{9,15}$", RegexOptions.Compiled)]
        private static partial Regex MyRegex();
    }
}