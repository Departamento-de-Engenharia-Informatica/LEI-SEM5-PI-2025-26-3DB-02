using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents a structured postal address as a Value Object in DDD.
    /// - Has **no identity** (equality is based on its values)
    /// - Is **immutable** (values are set once at construction)
    /// - Can be embedded in Entities or Aggregate Roots (e.g., Customer, Company)
    /// </summary>
    public sealed class Address : ValueObject
    {
        /// <summary>
        /// Street name and number.
        /// </summary>
        public string Street { get; }

        /// <summary>
        /// City or locality.
        /// </summary>
        public string City { get; }

        /// <summary>
        /// Postal code or ZIP code.
        /// </summary>
        public string PostalCode { get; }

        /// <summary>
        /// Country name.
        /// </summary>
        public string Country { get; }

        /// <summary>
        /// Protected parameterless constructor.
        /// Required by ORMs (like EF Core) to materialize objects from the database.
        /// Should not be used directly in domain logic.
        /// </summary>
        protected Address()
        {
            Street = string.Empty;
            City = string.Empty;
            PostalCode = string.Empty;
            Country = string.Empty;
        }

        /// <summary>
        /// Creates a new Address value object with validation.
        /// </summary>
        /// <param name="street">The street name and number.</param>
        /// <param name="city">The city or locality.</param>
        /// <param name="postalCode">The postal or ZIP code.</param>
        /// <param name="country">The country name.</param>
        /// <exception cref="ArgumentException">Thrown if any field is null or blank.</exception>
        public Address(string street, string city, string postalCode, string country)
        {
            Street = ValidateNonEmpty(street, nameof(Street));
            City = ValidateNonEmpty(city, nameof(City));
            Country = ValidateNonEmpty(country, nameof(Country));
            PostalCode = ValidateNonEmpty(postalCode, nameof(PostalCode));
            ValidatePostalCodeForCountry(PostalCode, Country);
        }

        /// <summary>
        /// Factory method for creating an Address in a more expressive way.
        /// </summary>
        public static Address Create(string street, string city, string postalCode, string country)
            => new(street, city, postalCode, country);

        /// <summary>
        /// Returns a human-readable string representation of the address.
        /// Useful for UI, logs, and debugging.
        /// </summary>
        public override string ToString()
            => $"{Street}, {City}, {PostalCode}, {Country}";

        /// <summary>
        /// Defines which fields are compared when checking for equality.
        /// Two Address objects are equal if all components match (case-insensitive).
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return Street.ToLowerInvariant();
            yield return City.ToLowerInvariant();
            yield return PostalCode.ToLowerInvariant();
            yield return Country.ToLowerInvariant();
        }

        /// <summary>
        /// Compares this address to another for semantic equality (case-insensitive).
        /// Useful if you want to check "same address" without being affected by capitalization.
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
        /// Utility method to validate that a string is not null, empty, or whitespace.
        /// </summary>
        private static string ValidateNonEmpty(string value, string fieldName)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new ArgumentException($"{fieldName} cannot be null or blank.", fieldName);

            return value.Trim();
        }

        /// <summary>
        /// Validates the postal code format based on the provided country.
        /// Uses a dictionary of country-specific regex patterns for easy extensibility.
        /// </summary>
        private static void ValidatePostalCodeForCountry(string postalCode, string country)
        {
            var postalCodePatterns = new Dictionary<string, Regex>(StringComparer.OrdinalIgnoreCase)
            {
                // 🇵🇹 Portugal: 1234-567
                { "Portugal", new Regex(@"^\d{4}-\d{3}$") },

                // 🇪🇸 Spain: 5 digits (e.g., 28013)
                { "Spain", new Regex(@"^\d{5}$") },

                // 🇫🇷 France: 5 digits (e.g., 75001)
                { "France", new Regex(@"^\d{5}$") },

                // 🇩🇪 Germany: 5 digits (e.g., 10115)
                { "Germany", new Regex(@"^\d{5}$") },

                // 🇮🇹 Italy: 5 digits (e.g., 00100)
                { "Italy", new Regex(@"^\d{5}$") }
            };
            
            if (postalCodePatterns.TryGetValue(country, out var regex))
            {
                if (!regex.IsMatch(postalCode))
                {
                    throw new ArgumentException(
                        $"Invalid postal code format for {country}. " +
                        $"Expected format: {GetExpectedFormatDescription(country)}");
                }
            }
            // Ignore unknown countries or throw an exception
            else
            {
                throw new NotSupportedException(
                    $"Postal code validation not implemented for country: {country}");
            }
        }

        /// <summary>
        /// Returns a human-readable description of the expected postal code format.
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