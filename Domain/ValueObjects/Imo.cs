using System.Globalization;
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
        /// Backing numeric value (7-digit IMO as integer).
        /// </summary>
        private int Number { get; }

        /// <summary>
        /// Creates a new IMO from a 7-digit integer with check digit validation.
        /// </summary>
        /// <param name="imo">7-digit IMO number (including check digit).</param>
        /// <exception cref="ArgumentException">If the number is not 7 digits or the check digit is invalid.</exception>
        public Imo(int imo) : base(imo)
        {
            ValidatePositive(imo);
            ValidateSevenDigits(imo);
            if (!HasValidChecksum(imo))
                throw new ArgumentException($"Invalid IMO check digit for value '{imo:D7}'.", nameof(imo));

            Number = imo;
        }

        /// <summary>
        /// Creates a new IMO from a string (e.g., "IMO 1234567" or "1234567").
        /// </summary>
        /// <param name="numberString">Input string with the IMO number.</param>
        /// <exception cref="ArgumentException">If parsing or check digit validation fails.</exception>
        public Imo(string numberString) : base(ParseAndValidate(numberString))
        {
            Number = ParseAndValidate(numberString);
        }

        /// <summary>
        /// Converts this identifier to its canonical 7-digit string (no prefix).
        /// </summary>
        public override string AsString() => Number.ToString("D7", CultureInfo.InvariantCulture);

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
        /// Returns the 7-digit integer if valid.
        /// </summary>
        private static int ParseAndValidate(string? text)
        {
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException("IMO string is required.", nameof(text));

            var normalized = Normalize(text);

            if (normalized.Length != 7 || !normalized.All(char.IsDigit))
                throw new ArgumentException($"IMO must have exactly 7 digits. Got '{text}'.", nameof(text));

            if (!int.TryParse(normalized, NumberStyles.None, CultureInfo.InvariantCulture, out var number))
                throw new ArgumentException($"Invalid IMO number format: '{text}'.", nameof(text));

            return !HasValidChecksum(number) ? 
                throw new ArgumentException($"Invalid IMO check digit for value '{normalized}'.", nameof(text)) : number;
        }

        /// <summary>
        /// Removes common prefixes/spaces and keeps only the digit sequence.
        /// Accepts formats like "IMO 1234567", "imo1234567", " 1234567 ".
        /// </summary>
        private static string Normalize(string input)
        {
            // Remove prefix "IMO"
            var trimmed = input.Trim();
            if (trimmed.StartsWith("IMO", StringComparison.OrdinalIgnoreCase))
                trimmed = trimmed[3..].Trim();

            // Remove spaces and non-digit characters
            trimmed = new string(trimmed.Where(char.IsDigit).ToArray());
            return trimmed;
        }

        /// <summary>
        /// Verifies that the integer is positive (helps catch obvious errors).
        /// </summary>
        private static void ValidatePositive(int number)
        {
            if (number <= 0)
                throw new ArgumentException("IMO number must be a positive integer.", nameof(number));
        }

        /// <summary>
        /// Ensures the integer has exactly 7 digits (0000001..9999999 accepted conceptually).
        /// </summary>
        private static void ValidateSevenDigits(int number)
        {
            // Range check enforces exactly 7 digits in numeric form
            if (number is < 1_000_000 or > 9_999_999)
                throw new ArgumentException("IMO number must be exactly 7 digits.", nameof(number));
        }

        /// <summary>
        /// Validates the IMO checksum (weights 7,6,5,4,3,2 on the first 6 digits).
        /// </summary>
        private static bool HasValidChecksum(int number)
        {
            var digits = number.ToString("D7", CultureInfo.InvariantCulture)
                               .Select(c => c - '0')
                               .ToArray();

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

        // ------------- Legacy hook (if EntityId calls CreateFromString) -------------

        /// <summary>
        /// If <see cref="EntityId"/> uses string-based construction and calls this method,
        /// we validate and return the parsed 7-digit integer.
        /// </summary>
        protected override object CreateFromString(string text)
        {
            return ParseAndValidate(text);
        }
    }
}