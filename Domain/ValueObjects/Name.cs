using APBA_PortManagementAPI.Domain.Shared;
using System.Text.RegularExpressions;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents a person's full name as a Value Object in DDD.
    /// - Has **no identity** (equality is based on its values)
    /// - Is **immutable** (values are set once at construction)
    /// - Provides **validation** to ensure correct name format
    /// </summary>
    public sealed class Name : ValueObject
    {
        /// <summary>
        /// Regular expression used to validate first and last names.
        /// Explanation:
        /// ^[\p{L}\p{M}\p{Nl}]      → must start with a letter (any language)
        /// [\p{L}\p{M}\p{Nl} ',.\-]* → may contain letters, spaces, apostrophes, commas, periods, or dashes
        /// $                        → must match the entire string
        /// 
        /// This ensures the name contains only valid human characters and common punctuation.
        /// </summary>
        private static readonly Regex VALID_NAME_REGEX =
            new(@"^[\p{L}\p{M}\p{Nl}][\p{L}\p{M}\p{Nl} ',.\-]*$", RegexOptions.Compiled | RegexOptions.IgnoreCase);

        /// <summary>
        /// First name of the person. Immutable after creation.
        /// </summary>
        public string FirstName { get; }

        /// <summary>
        /// Last name of the person. Immutable after creation.
        /// </summary>
        public string LastName { get; }

        /// <summary>
        /// Protected parameterless constructor.
        /// </summary>
        protected Name()
        {
            FirstName = string.Empty;
            LastName = string.Empty;
        }

        /// <summary>
        /// Public constructor used to create a new Name value object.
        /// Performs validation to ensure the name is not empty and contains only valid characters.
        /// </summary>
        /// <param name="firstName">The first name (non-empty, valid format).</param>
        /// <param name="lastName">The last name (non-empty, valid format).</param>
        /// <exception cref="ArgumentException">Thrown if the provided names are invalid.</exception>
        public Name(string firstName, string lastName)
        {
            if (string.IsNullOrWhiteSpace(firstName))
                throw new ArgumentException("First name is required.", nameof(firstName));

            if (string.IsNullOrWhiteSpace(lastName))
                throw new ArgumentException("Last name is required.", nameof(lastName));

            if (!VALID_NAME_REGEX.IsMatch(firstName))
                throw new ArgumentException($"Invalid first name: {firstName}", nameof(firstName));

            if (!VALID_NAME_REGEX.IsMatch(lastName))
                throw new ArgumentException($"Invalid last name: {lastName}", nameof(lastName));

            FirstName = firstName.Trim();
            LastName = lastName.Trim();
        }

        /// <summary>
        /// Factory method for creating a Name in a more expressive way.
        /// Useful for readability and consistency when creating value objects.
        /// </summary>
        public static Name Create(string firstName, string lastName) => new(firstName, lastName);

        /// <summary>
        /// Defines which properties should be compared when checking for equality.
        /// In this case, equality depends on the first and last name (case-insensitive).
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return FirstName.ToLowerInvariant();
            yield return LastName.ToLowerInvariant();
        }

        /// <summary>
        /// Returns the full name as a string (e.g., "John Smith").
        /// </summary>
        public override string ToString() => $"{FirstName} {LastName}";
    }
}  