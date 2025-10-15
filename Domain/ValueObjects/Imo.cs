using System.Globalization;
using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Strongly-typed identifier for a vessel's IMO number.
    /// - Exactly 7 digits (e.g., 1234567)
    /// - The last digit is a check digit per the IMO algorithm (weights 7..2)
    /// - Accepts inputs like "IMO 1234567" or "1234567"
    /// </summary>
    public sealed class Imo : EntityId
    {
        /// <summary>
        /// Backing string value (7-digit IMO as string).
        /// </summary>
        public string Number { get; private set; }

        /// <summary>
        /// Creates a new IMO from a string (e.g., "IMO 1234567" or "1234567").
        /// </summary>
        /// <param name="number">Input string with the IMO number.</param>
        /// <exception cref="ArgumentException">If parsing or check digit validation fails.</exception>
        [JsonConstructor]
        public Imo(string number) : base(ParseAndValidate(number))
        {
            Number = Normalize(number);
        }

        private Imo() : base() { } // For ORM

        /// <summary>
        /// Converts this identifier to its canonical 7-digit string (no prefix).
        /// </summary>
        public override string AsString() => Number;

        /// <summary>
        /// Returns a display-friendly representation ("IMO 1234567").
        /// </summary>
        public override string ToString() => $"IMO {AsString()}";

        // ------------- Static helpers (parsing & validation) -------------

        /// <summary>
        /// Validates syntactically and semantically (check digit) an IMO string.
        /// Accepts "IMO 1234567" or "1234567".
        /// </summary>
        public static bool IsValid(string? text)
        {
            try
            {
                _ = ParseAndValidate(text);
                return true;
            }
            catch
            {
                return false;
            }
        }

        /// <summary>
        /// Parses a string, normalizes, and validates against the IMO checksum.
        /// Returns the 7-digit string if valid.
        /// </summary>
        private static string ParseAndValidate(string? text)
        {
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException("IMO string is required.", nameof(text));

            var normalized = Normalize(text);

            if (normalized.Length != 7 || !normalized.All(char.IsDigit))
                throw new ArgumentException($"IMO must have exactly 7 digits. Got '{text}'.", nameof(text));

            if (!HasValidChecksum(normalized))
                throw new ArgumentException($"Invalid IMO check digit for value '{normalized}'.", nameof(text));

            return normalized;
        }

        /// <summary>
        /// Removes common prefixes/spaces and keeps only the digit sequence.
        /// Accepts formats like "IMO 1234567", "imo1234567", " 1234567 ".
        /// </summary>
        private static string Normalize(string input)
        {
            var trimmed = input.Trim();
            if (trimmed.StartsWith("IMO", StringComparison.OrdinalIgnoreCase))
                trimmed = trimmed[3..].Trim();

            trimmed = new string(trimmed.Where(char.IsDigit).ToArray());
            return trimmed;
        }

        /// <summary>
        /// Validates the IMO checksum (weights 7,6,5,4,3,2 on the first 6 digits).
        /// </summary>
        private static bool HasValidChecksum(string number)
        {
            var digits = number.Select(c => c - '0').ToArray();

            if (digits.Length != 7)
                return false;

            var sum =
                digits[0] * 7 +
                digits[1] * 6 +
                digits[2] * 5 +
                digits[3] * 4 +
                digits[4] * 3 +
                digits[5] * 2;

            var check = sum % 10;
            return check == digits[6];
        }

        /// <summary>
        /// If <see cref="EntityId"/> uses string-based construction and calls this method,
        /// we validate and return the parsed 7-digit string.
        /// </summary>
        protected override object CreateFromString(string text)
        {
            return ParseAndValidate(text);
        }
    }
}
