using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers
{
    /// <summary>
    /// Represents a container identifier based on the ISO 6346 standard.
    /// - Used to uniquely identify shipping containers (e.g., "MSCU6639871")
    /// - Follows the format: 4 letters (owner) + 6 digits (serial) + 1 digit (check digit)
    /// - This class is a strongly-typed EntityId with built-in validation
    /// </summary>
    public sealed partial class ContainerId : EntityId
    {
        /// <summary>
        /// Regular expression to validate the basic ISO 6346 format:
        /// - 4 uppercase letters
        /// - 7 digits (6 serial + 1 check digit)
        /// </summary>
        private static readonly Regex Iso6346Regex =
            MyRegex();
        
        /// <summary>
        /// ISO 6346 letter-to-value map used for computing the container check digit.
        /// </summary>
        /// <remarks>
        /// Per ISO 6346, letters A..Z are mapped to specific integers with gaps
        /// (there are no values 11, 22, or 33). This table is the canonical mapping:
        /// A=10, B=12, C=13, D=14, E=15, F=16, G=17, H=18, I=19, J=20, K=21, L=23,
        /// M=24, N=25, O=26, P=27, Q=28, R=29, S=30, T=31, U=32, V=34, W=35, X=36,
        /// Y=37, Z=38. These values are multiplied by 2^position (position 0..9)
        /// when calculating the check digit for the first 10 characters.
        /// </remarks>
        private static readonly Dictionary<char,int> Iso6346Letter = new()
        {
            ['A']=10, ['B']=12, ['C']=13, ['D']=14, ['E']=15, ['F']=16, ['G']=17, ['H']=18,
            ['I']=19, ['J']=20, ['K']=21, ['L']=23, ['M']=24, ['N']=25, ['O']=26, ['P']=27,
            ['Q']=28, ['R']=29, ['S']=30, ['T']=31, ['U']=32, ['V']=34, ['W']=35, ['X']=36,
            ['Y']=37, ['Z']=38
        };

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
            return !HasValidCheckDigit(normalized) ? throw new ArgumentException("ContainerId has invalid ISO 6346 check digit.",
                nameof(text)) : normalized;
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
            var expected = code[^1] - '0';

            var sum = 0;
            // Compute value for first 10 characters (4 letters + 6 digits)
            for (var i = 0; i < 10; i++)
            {
                var v = CharToIso6346Value(code[i]);
                var weight = 1 << i; // 2^i
                sum += v * weight;
            }

            var remainder = sum % 11;
            var actual = remainder % 10;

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
            c = char.ToUpperInvariant(c);
            if (char.IsDigit(c)) return c - '0';
            return Iso6346Letter.TryGetValue(c, out var v) ? v : 
                throw new ArgumentException($"Invalid ISO 6346 character: '{c}'");
        }

        /// <summary>
        /// Compiled regular expression used to validate an IMO number.
        /// </summary>
        /// <remarks>
        /// Pattern explanation:
        /// - <c>^[A-Z]{4}</c> → exactly 4 uppercase letters (e.g., "ABCD")  
        /// - <c>\d{7}$</c> → followed by exactly 7 digits (e.g., "1234567")  
        /// 
        /// Example of a valid IMO code: <c>ABCD1234567</c>
        /// </remarks>
        /// <returns>A compiled regular expression for IMO validation.</returns>
        [GeneratedRegex(@"^[A-Z]{4}\d{7}$", RegexOptions.Compiled)]
        private static partial Regex MyRegex();
    }
}