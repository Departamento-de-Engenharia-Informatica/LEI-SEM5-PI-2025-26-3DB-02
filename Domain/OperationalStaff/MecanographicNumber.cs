using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.OperationalStaff
{
    /// <summary>
    /// Represents a Mecanographic Number as an EntityId in DDD.
    /// - Must contain exactly 10 digits.
    /// - Immutable once created.
    /// - Used as a unique identifier.
    /// </summary>
    public sealed class MecanographicNumber : EntityId
    {
        /// <summary>
        /// Regex to validate the mecanographic number.
        /// - ^      → start of string
        /// - \d{10} → exactly 10 digits
        /// - $      → end of string
        /// </summary>
        private static readonly Regex VALID_NUMBER_REGEX =
            new(@"^\d{10}$", RegexOptions.Compiled);

        /// <summary>
        /// Protected constructor for ORM / serialization.
        /// </summary>
        protected MecanographicNumber() : base("0000000000") { }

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
            if (!VALID_NUMBER_REGEX.IsMatch(normalized))
                throw new ArgumentException("Mecanographic number must be exactly 10 digits.", nameof(text));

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
    }
}