using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents an Email as a Value Object in DDD.
    /// - Immutable once created
    /// - No identity (compared by value)
    /// - Validates format using a regular expression
    /// </summary>
    public sealed class Email : ValueObject
    {
        /// <summary>
        /// Regex for validating email addresses.
        /// Explanation:
        /// ^[^\s@]+      → must start with one or more characters that are not whitespace or '@'
        /// @             → must contain a single '@'
        /// [^\s@]+       → domain name part (again, no whitespace or '@')
        /// \.            → must contain a dot
        /// [^\s@]+$      → top-level domain (again, no whitespace or '@'), until the end
        /// 
        /// This is a simplified email regex.
        /// It covers most real-world cases without being overly complex (RFC 5322 is too permissive).
        /// </summary>
        private static readonly Regex VALID_EMAIL_REGEX =
            new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

        /// <summary>
        /// Email address value. Immutable after creation.
        /// </summary>
        public string Address { get; }

        /// <summary>
        /// Protected parameterless constructor.
        /// </summary>
        protected Email()
        {
            Address = string.Empty;
        }

        /// <summary>
        /// Creates a new Email value object with validation.
        /// </summary>
        /// <param name="address">The email address string.</param>
        /// <exception cref="ArgumentException">Thrown if the email is null, empty, or invalid.</exception>
        public Email(string address)
        {
            if (string.IsNullOrWhiteSpace(address))
                throw new ArgumentException("Email is required.", nameof(address));

            if (!VALID_EMAIL_REGEX.IsMatch(address))
                throw new ArgumentException($"Invalid email format: {address}", nameof(address));

            Address = address.Trim();
        }

        /// <summary>
        /// Factory method to create an Email in a more expressive way.
        /// </summary>
        public static Email Create(string address) => new(address);

        /// <summary>
        /// Defines the components that determine equality.
        /// Only the email address value is compared (case-insensitive).
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return Address.ToLowerInvariant();
        }

        /// <summary>
        /// Returns the email address as string.
        /// </summary>
        public override string ToString() => Address;
    }
}
