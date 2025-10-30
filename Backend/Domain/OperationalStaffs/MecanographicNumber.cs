using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.OperationalStaffs
{
    /// <summary>
    /// Represents a Mecanographic Number as an EntityId in DDD.
    /// - Must contain exactly 10 digits.
    /// - Immutable once created.
    /// - Used as a unique identifier.
    /// </summary>
    public sealed partial class MecanographicNumber : EntityId
    {
        /// <summary>
        /// Regex to validate the mecanographic number.
        /// - ^      → start of string
        /// - \d{10} → exactly 10 digits
        /// - $      → end of string
        /// </summary>
        private static readonly Regex ValidNumberRegex =
            MyRegex();

        /// <summary>
        /// Creates a new MecanographicNumber with validation.
        /// </summary>
        /// <param name="number">The mecanographic number (must be 10 digits).</param>
        public MecanographicNumber(string number) : base(number) { }

        /// <summary>
        /// Validates and normalizes the mecanographic number from string.
        /// </summary>
        protected override object CreateFromString(string text)
        {
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException("Mecanographic number is required.", nameof(text));

            var normalized = text.Trim();
            return !ValidNumberRegex.IsMatch(normalized) ? 
                throw new ArgumentException("Mecanographic number must be exactly 10 digits.", nameof(text)) : normalized;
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
        /// Compiled regular expression used to validate a numeric identifier consisting of exactly 10 digits.
        /// </summary>
        /// <remarks>
        /// Pattern explanation:
        /// - <c>^</c> → start of string  
        /// - <c>\d{10}</c> → exactly 10 digits (0–9)  
        /// - <c>$</c> → end of string  
        ///
        /// Example of a valid value: <c>1234567890</c>
        /// </remarks>
        /// <returns>A compiled regular expression for validating 10-digit numeric identifiers.</returns>
        [GeneratedRegex(@"^\d{10}$", RegexOptions.Compiled)]
        private static partial Regex MyRegex();
    }
}