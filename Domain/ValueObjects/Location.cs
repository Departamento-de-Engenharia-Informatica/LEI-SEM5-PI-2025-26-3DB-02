using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.ValueObjects
{
    /// <summary>
    /// Represents a location inside the port.
    /// - Value Object (immutable, equality by values)
    /// - Example: Terminal "T1", Berth "B04"
    /// </summary>
    public sealed class Location : ValueObject
    {
        /// <summary>
        /// Terminal name (e.g., "T1", "North", "Main").
        /// </summary>
        public string TerminalName { get; }

        /// <summary>
        /// Berth code (e.g., "B01", "Q7").
        /// </summary>
        public string BerthCode { get; }

        /// <summary>
        /// Creates a new Location with validation.
        /// </summary>
        public Location(string terminalName, string berthCode)
        {
            if (string.IsNullOrWhiteSpace(terminalName))
                throw new ArgumentException("Terminal name is required.", nameof(terminalName));
            if (string.IsNullOrWhiteSpace(berthCode))
                throw new ArgumentException("Berth code is required.", nameof(berthCode));

            TerminalName = terminalName.Trim();
            BerthCode    = berthCode.Trim();
        }

        /// <summary>
        /// Equality components (Terminal + Berth).
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return TerminalName.ToLowerInvariant();
            yield return BerthCode.ToLowerInvariant();
        }

        /// <summary>
        /// Human-readable representation.
        /// </summary>
        public override string ToString() => $"{TerminalName} / {BerthCode}";
    }
}