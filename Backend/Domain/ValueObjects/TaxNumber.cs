using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents a Tax Number as an EntityId in DDD.
    /// - Must contain exactly 9 digits.
    /// - Immutable once created.
    /// - Used as a unique identifier.
    /// </summary>
    public sealed partial class TaxNumber : EntityId
    {
        /// <summary>
        /// Regex to validate the tax number.
        /// - ^      → start of string
        /// - \d{9}  → exactly 9 digits
        /// - $      → end of string
        /// </summary>
        private static readonly Regex ValidNumberRegex = MyRegex();

        /// <summary>
        /// Creates a new TaxNumber with validation.
        /// </summary>
        /// <param name="number">The tax number (must be 9 digits).</param>
        [JsonConstructor]
        public TaxNumber(string entityId) : base(entityId)
        {
        }

        private TaxNumber() : base() { } // For ORM

        /// <summary>
        /// Validates and normalizes the tax number from string.
        /// </summary>
        protected override object CreateFromString(string text)
        {
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException("Tax number is required.", nameof(text));

            var normalized = text.Trim();
            if (!ValidNumberRegex.IsMatch(normalized))
                throw new ArgumentException("Tax number must be exactly 9 digits.", nameof(text));

            return normalized;
        }

        /// <summary>
        /// Returns the number as string.
        /// </summary>
        public override string AsString() => (string)ObjValue;

        /// <summary>
        /// Returns the number as string.
        /// </summary>
        public override string ToString() => AsString();

        /// <summary>
        /// Compiled regular expression used to validate a numeric identifier consisting of exactly 9 digits.
        /// </summary>
        [GeneratedRegex(@"^\d{9}$", RegexOptions.Compiled)]
        private static partial Regex MyRegex();
    }
}
