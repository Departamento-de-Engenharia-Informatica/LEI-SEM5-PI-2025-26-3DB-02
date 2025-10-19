using System;
using System.Linq;
using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Strongly-typed identifier for a vessel's IMO number.
    /// - Exactly 7 digits (e.g., 1234567)
    /// - The last digit is a check digit per the IMO algorithm (weights 7..2)
    /// </summary>
    public sealed class Imo : EntityId
    {
        /// <summary>
        /// Backing int value for the IMO number.
        /// </summary>
        public int Number { get; private set; }

        /// <summary>
        /// Creates a new IMO from an int.
        /// </summary>
        /// <param name="number">7-digit IMO number.</param>
        /// <exception cref="ArgumentException">If check digit validation fails or number is invalid.</exception>
        [JsonConstructor]
        public Imo(int number) : base(number)
        {
            Number = number;
            if (!IsValid(number))
                throw new ArgumentException($"Invalid IMO number '{number}'.", nameof(number));
        }

        private Imo() : base() { } // For ORM

        /// <summary>
        /// Returns the 7-digit IMO number as string.
        /// </summary>
        public override string AsString() => Number.ToString("D7");

        /// <summary>
        /// Display-friendly format: "IMO 1234567".
        /// </summary>
        public override string ToString() => $"IMO {AsString()}";

        // ------------------ Static helpers ------------------

        /// <summary>
        /// Validates the IMO number (7 digits + correct checksum).
        /// </summary>
        public static bool IsValid(int number)
        {
            var digits = number.ToString("D7").Select(c => c - '0').ToArray();
            if (digits.Length != 7)
                return false;

            var sum = digits[0] * 7 +
                      digits[1] * 6 +
                      digits[2] * 5 +
                      digits[3] * 4 +
                      digits[4] * 3 +
                      digits[5] * 2;

            var check = sum % 10;
            return check == digits[6];
        }

        /// <summary>
        /// Required override from EntityId for string-based creation.
        /// Converts string to int and validates.
        /// </summary>
        protected override object CreateFromString(string text)
        {
            if (!int.TryParse(text, out var number))
                throw new ArgumentException($"IMO must be numeric. Got '{text}'", nameof(text));

            if (!IsValid(number))
                throw new ArgumentException($"Invalid IMO number '{number}'.", nameof(text));

            return number;
        }
    }
}
