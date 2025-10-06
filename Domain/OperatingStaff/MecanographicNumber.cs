using System.Text.RegularExpressions;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{

    /// <summary>
    /// Represents a Mecanographic Number as a Value Object in DDD.
    /// - Must contain **exactly 10 digits**.
    /// - Immutable once created.
    /// - Compared by value (no identity property).
    /// </summary>
    public sealed class MecanographicNumber : ValueObject
    {   
        /// <summary>
        /// Regex for validating mecanographic numbers.
        /// - ^      → start of string
        /// - \d{10} → exactly 10 digits
        /// - $      → end of string
        /// </summary>
        private static readonly Regex VALID_NUMBER_REGEX =
            new(@"^\d{10}$", RegexOptions.Compiled);
        
        /// <summary>
        /// The mecanographic number value.
        /// Immutable after creation.
        /// </summary>
        public string Number { get; }

        /// <summary>
        /// Protected parameterless constructor for ORM / serialization.
        /// </summary>
        protected MecanographicNumber()
        {
            Number = string.Empty;
        }
        
        /// <summary>
        /// Creates a new MecanographicNumber value object with validation.
        /// </summary>
        /// <param name="number">The mecanographic number string.</param>
        /// <exception cref="ArgumentException">
        /// Thrown if the number is null, empty, or does not have exactly 10 digits.
        /// </exception>
        public MecanographicNumber(string number)
        {
            if (string.IsNullOrWhiteSpace(number))
                throw new ArgumentException("Mecanographic number is required.", nameof(number));

            number = number.Trim();

            if (!VALID_NUMBER_REGEX.IsMatch(number))
                throw new ArgumentException($"Mecanographic number must be exactly 10 digits: {number}",
                    nameof(number));

            Number = number;

        }
        
        /// <summary>
        /// Factory method to create a MecanographicNumber in a more expressive way.
        /// </summary>
        public static MecanographicNumber Create(string number) => new(number);
        
        /// <summary>
        /// Defines the components that determine equality.
        /// Only the number value is compared.
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return Number;
        }
        
        /// <summary>
        /// Returns the mecanographic number as string.
        /// </summary>
        public override string ToString() => Number;

    }

}