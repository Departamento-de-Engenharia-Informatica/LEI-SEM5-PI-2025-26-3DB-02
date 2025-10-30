using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents a postal address.
    /// - Value Object (immutable, equality by value)
    /// - Includes basic postal code validation by country
    /// </summary>
    public sealed class Address : IValueObject, IEquatable<Address>
    {
        /// <summary>
        /// Street and number (e.g., "Rua das Flores 12").
        /// </summary>
        public string Street { get; }

        /// <summary>
        /// City or locality name.
        /// </summary>
        public string City { get; }

        /// <summary>
        /// Postal or ZIP code.
        /// </summary>
        public string PostalCode { get; }

        /// <summary>
        /// Country name.
        /// </summary>
        public string Country { get; }

        /// <summary>
        /// Creates a new address with validation.
        /// </summary>
        /// <param name="street">Street and number.</param>
        /// <param name="city">City or locality.</param>
        /// <param name="postalCode">Postal code.</param>
        /// <param name="country">Country name.</param>
        /// <exception cref="ArgumentException">Thrown when any field is invalid.</exception>
        ///
        public Address (){}
        
        [JsonConstructor]
        public Address(string street, string city, string postalCode, string country)
        {
            Street = ValidateNonEmpty(street, nameof(Street));
            City = ValidateNonEmpty(city, nameof(City));
            Country = ValidateNonEmpty(country, nameof(Country));
            PostalCode = ValidateNonEmpty(postalCode, nameof(PostalCode));
            ValidatePostalCodeForCountry(PostalCode, Country);
        }

        /// <summary>
        /// Factory method for easier creation.
        /// </summary>
        public static Address Create(string street, string city, string postalCode, string country)
            => new(street, city, postalCode, country);

        /// <summary>
        /// Values used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return Street.ToLowerInvariant();
            yield return City.ToLowerInvariant();
            yield return PostalCode.ToLowerInvariant();
            yield return Country.ToLowerInvariant();
        }

        /// <summary>
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            return other is Address o && Equals(o);
        }

        /// <summary>
        /// Checks equality with another Address instance.
        /// </summary>
        public bool Equals(Address? other)
        {
            if (other is null) return false;

            using var thisValues = GetEqualityComponents().GetEnumerator();
            using var otherValues = other.GetEqualityComponents().GetEnumerator();

            while (thisValues.MoveNext() && otherValues.MoveNext())
            {
                var x = thisValues.Current;
                var y = otherValues.Current;

                if (x is null ^ y is null) return false;
                if (x is not null && !x.Equals(y)) return false;
            }

            return !thisValues.MoveNext() && !otherValues.MoveNext();
        }

        /// <summary>
        /// Compares this instance with another object.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Returns a hash code based on the equality components.
        /// </summary>
        public override int GetHashCode() =>
            GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(Address? left, Address? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(Address? left, Address? right) => !Equals(left, right);

        /// <summary>
        /// Checks if two addresses represent the same physical location (case-insensitive).
        /// </summary>
        public bool SameAs(Address other)
        {
            if (other is null) return false;

            return Street.Equals(other.Street, StringComparison.OrdinalIgnoreCase)
                && City.Equals(other.City, StringComparison.OrdinalIgnoreCase)
                && PostalCode.Equals(other.PostalCode, StringComparison.OrdinalIgnoreCase)
                && Country.Equals(other.Country, StringComparison.OrdinalIgnoreCase);
        }

        /// <summary>
        /// Returns the full address as text.
        /// </summary>
        public override string ToString() => $"{Street}, {City}, {PostalCode}, {Country}";

        /// <summary>
        /// Validates that a string field is not empty.
        /// </summary>
        private static string ValidateNonEmpty(string value, string fieldName)
        {
            return string.IsNullOrWhiteSpace(value) ? throw new ArgumentException($"{fieldName} cannot be null or blank.",
                fieldName) : value.Trim();
        }

        /// <summary>
        /// Validates the postal code format according to the given country.
        /// </summary>
        private static void ValidatePostalCodeForCountry(string postalCode, string country)
        {
            var postalCodePatterns = new Dictionary<string, Regex>(StringComparer.OrdinalIgnoreCase)
            {
                { "Portugal", new Regex(@"^\d{4}-\d{3}$") },
                { "Spain", new Regex(@"^\d{5}$") },
                { "France", new Regex(@"^\d{5}$") },
                { "Germany", new Regex(@"^\d{5}$") },
                { "Italy", new Regex(@"^\d{5}$") }
            };

            if (postalCodePatterns.TryGetValue(country, out var regex))
            {
                if (!regex.IsMatch(postalCode))
                    throw new ArgumentException($"Invalid postal code format for {country}. " +
                                                $"Expected {GetExpectedFormatDescription(country)}");
            }
            else
            {
                throw new NotSupportedException($"Postal code validation not implemented for country: {country}");
            }
        }

        /// <summary>
        /// Returns a human-readable description of the expected postal code format per country.
        /// </summary>
        private static string GetExpectedFormatDescription(string country) => country switch
        {
            "Portugal" => "1234-567",
            "Spain" => "5 digits (e.g., 28013)",
            "France" => "5 digits (e.g., 75001)",
            "Germany" => "5 digits (e.g., 10115)",
            "Italy" => "5 digits (e.g., 00100)",
            _ => "unknown format"
        };
    }
}