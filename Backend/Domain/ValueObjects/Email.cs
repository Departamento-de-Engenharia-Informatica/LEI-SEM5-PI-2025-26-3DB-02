using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents an email address as a Value Object.
    /// - Immutable after creation
    /// - Validated using a simple and practical regex
    /// - Equality is case-insensitive
    /// </summary>
    public sealed partial class Email : IValueObject, IEquatable<Email>
    {
        /// <summary>
        /// Regular expression used for validating email addresses.
        /// Matches typical formats like "user@example.com".
        /// </summary>
        private static readonly Regex ValidEmailRegex =
            MyRegex();

        /// <summary>
        /// Email address value.
        /// </summary>
        public string Address { get; }

        /// <summary>
        /// Creates a new validated email address.
        /// </summary>
        /// <param name="address">Email string (e.g., "user@example.com").</param>
        /// <exception cref="ArgumentException">Thrown if the email is null, empty, or invalid.</exception>
        private Email(string address)
        {
            if (string.IsNullOrWhiteSpace(address))
                throw new ArgumentException("Email is required.", nameof(address));

            if (!ValidEmailRegex.IsMatch(address))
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
            return other is Email o && Equals(o);
        }

        /// <summary>
        /// Checks equality with another <see cref="Email"/> instance.
        /// Comparison is case-insensitive.
        /// </summary>
        public bool Equals(Email? other)
        {
            return other is not null && string.Equals(Address, other.Address, StringComparison.OrdinalIgnoreCase);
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
        
        /// <summary>
        /// Compiled regular expression used to validate an email address.
        /// </summary>
        /// <remarks>
        /// Pattern explanation:
        /// - <c>^[^\s@]+</c> → one or more characters that are not whitespace or '@' (local part)  
        /// - <c>@</c> → literal '@' symbol  
        /// - <c>[^\s@]+</c> → one or more valid domain characters (no spaces or '@')  
        /// - <c>\.</c> → literal dot separating domain and TLD  
        /// - <c>[^\s@]+$</c> → one or more valid characters for the top-level domain  
        ///
        /// This regex is compiled and case-insensitive (<see cref="RegexOptions.IgnoreCase"/>),
        /// and uses the <c>"pt-PT"</c> culture for processing.
        /// </remarks>
        /// <returns>A compiled, case-insensitive regex for validating email addresses.</returns>
        [GeneratedRegex(@"^[^\s@]+@[^\s@]+\.[^\s@]+$", RegexOptions.IgnoreCase | RegexOptions.Compiled, "pt-PT")]
        private static partial Regex MyRegex();
    }
}