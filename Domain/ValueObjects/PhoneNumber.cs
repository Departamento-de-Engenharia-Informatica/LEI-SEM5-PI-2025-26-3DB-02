using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{

    /// <summary>
    /// Represents a Phone Number as a Value Object in DDD.
    /// - Immutable once created.
    /// - Compared by value (no identity property).
    /// - Supports optional international format (e.g., +351912345678 or 912345678).
    /// </summary>
    public sealed class PhoneNumber : ValueObject
    {
        /// <summary>
        /// Regex for validating phone numbers.
        /// Explanation:
        /// ^\+?\d{9,15}$ 
        /// - ^       → start of string
        /// - \+?     → optional '+' for international prefix
        /// - \d{9,15} → between 9 and 15 digits
        /// - $       → end of string
        /// This allows most local and international numbers.
        /// </summary>
        private static readonly Regex VALID_PHONE_REGEX =
            new(@"^\+?\d{9,15}$", RegexOptions.Compiled);

        /// <summary>
        /// The phone number value, immutable after creation.
        /// </summary>
        public string Number { get; }

        /// <summary>
        /// Protected parameterless constructor for ORM / serialization.
        /// </summary>
        protected PhoneNumber()
        {
            Number = string.Empty;
        }

        /// <summary>
        /// Creates a new PhoneNumber value object with validation.
        /// </summary>
        /// <param name="number">The phone number string.</param>
        /// <exception cref="ArgumentException">
        /// Thrown if the number is null, empty, or invalid.
        /// </exception>
        public PhoneNumber(string number)
        {
            if (string.IsNullOrWhiteSpace(number))
                throw new ArgumentException("Phone number is required.", nameof(number));

            number = number.Trim();

            if (!VALID_PHONE_REGEX.IsMatch(number))
                throw new ArgumentException(
                    $"Invalid phone number format: {number}", nameof(number));

            Number = number;
        }

        /// <summary>
        /// Factory method to create a PhoneNumber in a more expressive way.
        /// </summary>
        public static PhoneNumber Create(string number) => new(number);

        /// <summary>
        /// Defines the components that determine equality.
        /// Only the number value is compared.
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return Number;
        }

        /// <summary>
        /// Returns the phone number as string.
        /// </summary>
        public override string ToString() => Number;
    }


}