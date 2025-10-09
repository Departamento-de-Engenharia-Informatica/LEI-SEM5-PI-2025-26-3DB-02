using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents a phone number as a Value Object.
    /// - Immutable after creation
    /// - Validated using a simple international phone number pattern
    /// </summary>
    public sealed class PhoneNumber : IValueObject, IEquatable<PhoneNumber>
    {
        /// <summary>
        /// Regular expression for validating phone numbers.
        /// Allows optional '+' and 9–15 digits.
        /// </summary>
        private static readonly Regex VALID_PHONE_REGEX = new(@"^\+?\d{9,15}$", RegexOptions.Compiled);

        /// <summary>
        /// Phone number string value.
        /// </summary>
        private string Number { get; }

        /// <summary>
        /// Creates a new phone number with validation.
        /// </summary>
        /// <param name="number">Phone number in international format (e.g., "+351912345678").</param>
        /// <exception cref="ArgumentException">Thrown if the number is null, empty, or invalid.</exception>
        public PhoneNumber(string number)
        {
            if (string.IsNullOrWhiteSpace(number))
                throw new ArgumentException("Phone number is required.", nameof(number));

            number = number.Trim();

            if (!VALID_PHONE_REGEX.IsMatch(number))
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
            if (other is not PhoneNumber o) return false;
            return Equals(o);
        }

        /// <summary>
        /// Checks equality with another PhoneNumber instance.
        /// </summary>
        public bool Equals(PhoneNumber? other)
        {
            if (other is null) return false;
            return string.Equals(Number, other.Number, StringComparison.Ordinal);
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
    }
}