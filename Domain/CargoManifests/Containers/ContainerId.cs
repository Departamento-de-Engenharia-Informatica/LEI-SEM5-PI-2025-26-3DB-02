using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.CargoManifests.Containers
{
    /// <summary>
    /// Represents a container identifier based on the ISO 6346 standard.
    /// - Used to uniquely identify shipping containers (e.g., "MSCU6639871")
    /// - Follows the format: 4 letters (owner) + 6 digits (serial) + 1 digit (check digit)
    /// - This class is a strongly-typed EntityId with built-in validation
    /// </summary>
    public sealed class ContainerId : EntityId
    {
        /// <summary>
        /// Regular expression to validate the basic ISO 6346 format:
        /// - 4 uppercase letters
        /// - 7 digits (6 serial + 1 check digit)
        /// </summary>
        private static readonly Regex Iso6346Regex =
            new(@"^[A-Z]{4}\d{7}$", RegexOptions.Compiled);

        /// <summary>
        /// Protected constructor for ORM and serialization purposes.
        /// </summary>
        protected ContainerId() : base("XXXX0000000") { }

        /// <summary>
        /// Public constructor. Will validate the format and check digit automatically.
        /// </summary>
        public ContainerId(string value) : base(value) { }

        /// <summary>
        /// Factory method for more readable creation.
        /// </summary>
        public static ContainerId Create(string value) => new(value);

        /// <summary>
        /// Validates and normalizes the container ID string.
        /// - Ensures it is not empty
        /// - Checks the ISO 6346 format
        /// - Validates the check digit
        /// </summary>
        protected override object CreateFromString(string text)
        {
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException("ContainerId is required.", nameof(text));

            // Normalize input: trim spaces and convert to uppercase
            var normalized = text.Trim().ToUpperInvariant();

            // Check the basic ISO 6346 format
            if (!Iso6346Regex.IsMatch(normalized))
                throw new ArgumentException("ContainerId must match ISO 6346: 4 letters + 7 digits.", nameof(text));

            // Validate check digit according to ISO 6346 algorithm
            if (!HasValidCheckDigit(normalized))
                throw new ArgumentException("ContainerId has invalid ISO 6346 check digit.", nameof(text));

            return normalized;
        }

        /// <summary>
        /// Returns the container ID as a string.
        /// </summary>
        public override string AsString() => (string)ObjValue;

        /// <summary>
        /// Validates the check digit using the ISO 6346 algorithm.
        /// Algorithm:
        /// - Convert each of the first 10 characters to a numeric value (letters: 10..38)
        /// - Multiply each value by 2^position (position starts at 0)
        /// - Sum all products and compute sum % 11
        /// - The check digit is (sum % 11) % 10 and must match the last digit
        /// </summary>
        private static bool HasValidCheckDigit(string code)
        {
            // Last digit is the expected check digit
            int expected = code[^1] - '0';

            int sum = 0;
            // Compute value for first 10 characters (4 letters + 6 digits)
            for (int i = 0; i < 10; i++)
            {
                int v = CharToIso6346Value(code[i]);
                int weight = 1 << i; // 2^i
                sum += v * weight;
            }

            int remainder = sum % 11;
            int actual = remainder % 10;

            return actual == expected;
        }

        /// <summary>
        /// Converts a character to its ISO 6346 numeric value.
        /// - Digits: 0-9 as usual
        /// - Letters: Mapped according to ISO 6346 letter value table (10..38 with gaps)
        /// - Mapping uses a predefined table to avoid calculation errors
        /// </summary>
        private static int CharToIso6346Value(char c)
        {
            if (char.IsDigit(c)) return c - '0';

            // Map each letter to its ISO 6346 numeric value.
            // (Values skip some numbers intentionally according to the standard)
            return c switch
            {
                'A' => 10, 'B' => 12, 'C' => 13, 'D' => 14, 'E' => 15, 'F' => 16, 'G' => 17, 'H' => 18,
                'J' => 20, 'K' => 21, 'L' => 23, 'M' => 24, 'N' => 25, 'P' => 26, 'Q' => 27, 'R' => 28,
                'S' => 29, 'T' => 30, 'U' => 31, 'V' => 32, 'W' => 33, 'X' => 34, 'Y' => 35, 'Z' => 36,
                'I' => 19, // Rarely used, but included for completeness
                'O' => 25, // Some mappings treat 'O' as 25; included for compatibility
                _ => throw new ArgumentException($"Invalid ISO 6346 character: '{c}'")
            };
        }
    }
}