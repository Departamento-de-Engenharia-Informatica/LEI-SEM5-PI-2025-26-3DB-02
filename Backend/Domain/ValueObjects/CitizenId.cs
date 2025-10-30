using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents a Citizen Identification Number (e.g., NIF / Tax ID).
    /// - Implements <see cref="EntityId"/> so it can be used as the ID of entities (like CrewMember).
    /// - Immutable and validated.
    /// - Canonical format: 9 digits (e.g., "123456789").
    /// </summary>
    public sealed partial class CitizenId : EntityId
    {
        /// <summary>
        /// Regex validation for a valid citizen number.
        /// - Must be exactly 9 numeric digits.
        /// </summary>
        private static readonly Regex ValidCitizenRegex =
            MyRegex();

        /// <summary>
        /// Creates a new CitizenId instance.
        /// </summary>
        /// <param name="number">The citizen number string (must be 9 digits).</param>
        /// <exception cref="ArgumentException">Thrown if the number is invalid.</exception>
        public CitizenId(string number) : base(number) { }

        /// <summary>
        /// Factory method for readability.
        /// </summary>
        public static CitizenId Create(string number) => new(number);

        /// <summary>
        /// Validates and normalizes the citizen number before storing it.
        /// </summary>
        /// <param name="text">Raw citizen number input.</param>
        /// <returns>Canonical 9-digit string.</returns>
        /// <exception cref="ArgumentException">If number is null, empty, or invalid format.</exception>
        protected override object CreateFromString(string text)
        {
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException("Citizen number is required.", nameof(text));

            var normalized = text.Trim();

            return !ValidCitizenRegex.IsMatch(normalized) ? 
                throw new ArgumentException("Citizen number must have exactly 9 digits.", nameof(text)) : normalized;
        }

        /// <summary>
        /// Returns the canonical citizen number (always 9 digits).
        /// </summary>
        public override string AsString() => (string)ObjValue;

        /// <summary>
        /// Returns the first 3 digits (often used for regional identification).
        /// </summary>
        public string Prefix => AsString().Substring(0, 3);

        /// <summary>
        /// Returns the last 3 digits (useful for anonymized displays or grouping).
        /// </summary>
        public string Suffix => AsString().Substring(AsString().Length - 3);

        /// <summary>
        /// Returns a masked version (e.g., "***456789") for UI display.
        /// </summary>
        public string Masked => $"***{AsString()[3..]}";

        /// <summary>
        /// Returns the citizen number formatted with spaces (e.g., "123 456 789").
        /// </summary>
        public string Formatted => $"{AsString()[0..3]} {AsString()[3..6]} {AsString()[6..9]}";

        /// <summary>
        /// Returns the raw 9-digit number as a string (same as <see cref="AsString"/>).
        /// </summary>
        public override string ToString() => AsString();
        
        /// <summary>
        /// Compiled regular expression used to validate a numeric identifier consisting of exactly 9 digits.
        /// </summary>
        /// <remarks>
        /// Pattern explanation:
        /// - <c>^</c> → start of string  
        /// - <c>\d{9}</c> → exactly 9 digits (0–9)  
        /// - <c>$</c> → end of string  
        ///
        /// Example of a valid value: <c>123456789</c>
        /// </remarks>
        /// <returns>A compiled regular expression for validating 9-digit numeric identifiers.</returns>
        [GeneratedRegex(@"^\d{9}$", RegexOptions.Compiled)]
        private static partial Regex MyRegex();
    }
}