using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents an email address as a Value Object.
    /// - Immutable after creation
    /// - Validated using a simple and practical regex
    /// - Equality is case-insensitive
    /// </summary>
    public sealed class Email : IValueObject, IEquatable<Email>
    {
        /// <summary>
        /// Regular expression used for validating email addresses.
        /// Matches typical formats like "user@example.com".
        /// </summary>
        private static readonly Regex VALID_EMAIL_REGEX =
            new(@"^[^\s@]+@[^\s@]+\.[^\s@]+$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

        /// <summary>
        /// Email address value.
        /// </summary>
        private string Address { get; }

        /// <summary>
        /// Creates a new validated email address.
        /// </summary>
        /// <param name="address">Email string (e.g., "user@example.com").</param>
        /// <exception cref="ArgumentException">Thrown if the email is null, empty, or invalid.</exception>
        private Email(string address)
        {
            if (string.IsNullOrWhiteSpace(address))
                throw new ArgumentException("Email is required.", nameof(address));

            if (!VALID_EMAIL_REGEX.IsMatch(address))
                throw new ArgumentException($"Invalid email format: {address}", nameof(address));

            Address = address.Trim();
        }

        /// <summary>
        /// Factory method for creating a new <see cref="Email"/> instance.
        /// </summary>
        public static Email Create(string address) => new(address);

        /// <summary>
        /// Defines the components used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return Address.ToLowerInvariant();
        }

        /// <summary>
        /// Checks equality with another <see cref="IValueObject"/>.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            if (other is not Email o) return false;
            return Equals(o);
        }

        /// <summary>
        /// Checks equality with another <see cref="Email"/> instance.
        /// Comparison is case-insensitive.
        /// </summary>
        public bool Equals(Email? other)
        {
            if (other is null) return false;
            return string.Equals(Address, other.Address, StringComparison.OrdinalIgnoreCase);
        }

        /// <summary>
        /// Compares this instance with another object.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Returns a hash code based on the normalized email address.
        /// </summary>
        public override int GetHashCode() => Address.ToLowerInvariant().GetHashCode();

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(Email? left, Email? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(Email? left, Email? right) => !Equals(left, right);

        /// <summary>
        /// Returns the email address as a string.
        /// </summary>
        public override string ToString() => Address;
    }
}