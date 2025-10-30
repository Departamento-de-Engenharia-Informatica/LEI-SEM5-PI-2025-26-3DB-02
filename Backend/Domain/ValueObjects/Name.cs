using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents a person's full name as an EntityId in Domain-Driven Design (DDD).
    /// It is immutable but still works with Entity Framework Core.
    /// </summary>
    public sealed partial class Name : EntityId
    {
        /// Regular expression to validate names
        private static readonly Regex ValidNameRegex = MyRegex();

        /// Private fields used by EF Core (backing fields)
        private string _firstName = default!;
        private string _lastName = default!;

        /// Private constructor for EF Core
        private Name() : base() { }
        
        /// Constructor used when deserializing from JSON
        [JsonConstructor]
        public Name(string firstName, string lastName)
            : base($"{firstName} {lastName}")
        {
            _firstName = firstName;
            _lastName = lastName;
        }

        /// Constructor that takes a full name (e.g., "John Smith")
        public Name(string fullName) : base(fullName)
        {
            var parts = NormalizeSpaces(fullName.Trim()).Split(' ', StringSplitOptions.RemoveEmptyEntries);
            _firstName = parts[0];
            _lastName = parts.Length > 1 ? string.Join(' ', parts.Skip(1)) : "";
        }

        /// Creates the internal object value from a string
        protected override object CreateFromString(string text)
        {
            // Check if name is empty
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException("Name is required.", nameof(text));

            // Clean up extra spaces
            var normalized = NormalizeSpaces(text.Trim());
            var parts = normalized.Split(' ', StringSplitOptions.RemoveEmptyEntries);

            // Ensure both first and last names exist
            if (parts.Length < 2)
                throw new ArgumentException("Full name must include at least first and last names.", nameof(text));

            var first = parts[0];
            var last = string.Join(' ', parts.Skip(1));

            // Validate both parts of the name with the regex
            if (!ValidNameRegex.IsMatch(first))
                throw new ArgumentException($"Invalid first name: {first}", nameof(text));
            if (!ValidNameRegex.IsMatch(last))
                throw new ArgumentException($"Invalid last name: {last}", nameof(text));

            _firstName = first;
            _lastName = last;

            // Return the combined name in lowercase
            return $"{first} {last}";
        }

        /// Public read-only properties for EF Core and external use
        public string FirstName
        {
            get => _firstName;
            private set => _firstName = value;
        }

        public string LastName
        {
            get => _lastName;
            private set => _lastName = value;
        }

        /// Returns the name as a string value (from EntityId base class)
        public override string AsString() => (string)ObjValue;

        /// Returns the full name (no capitalization)
        public override string ToString() => $"{FirstName} {LastName}";

        /// Removes extra spaces (e.g., turns "John   Smith" into "John Smith")
        private static string NormalizeSpaces(string s)
        {
            var sb = new System.Text.StringBuilder(s.Length);
            var prevSpace = false;
            foreach (var ch in s)
            {
                if (char.IsWhiteSpace(ch))
                {
                    if (prevSpace) continue;
                    sb.Append(' '); prevSpace = true;
                }
                else
                {
                    sb.Append(ch); prevSpace = false;
                }
            }
            return sb.ToString();
        }

        /// Regex definition for valid names (letters, digits, accents, spaces, etc.)
        [GeneratedRegex(
            @"^[\p{L}\p{M}\p{Nl}\d][\p{L}\p{M}\p{Nl}\d ',.\-]*$",
            RegexOptions.IgnoreCase | RegexOptions.Compiled, "pt-PT")]
        private static partial Regex MyRegex();
    }
}