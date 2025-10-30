using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.ValueObjects
{
    /// <summary>
    /// Represents a physical location inside the port.
    /// - Value Object (immutable, equality by value)
    /// - Defined by terminal name and berth code
    /// </summary>
    public sealed class Location : IValueObject, IEquatable<Location>
    {
        /// <summary>
        /// Name of the terminal (e.g., "T1", "North", "Main").
        /// </summary>
        public string TerminalName { get; }

        /// <summary>
        /// Code of the berth within the terminal (e.g., "B01", "Q7").
        /// </summary>
        public string BerthCode { get; }
        
        /// <summary>
        /// Initializes a new instance of the <see cref="Location"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private Location(){}
        
        /// <summary>
        /// Creates a new location instance with validation.
        /// </summary>
        /// <param name="terminalName">Terminal name (required).</param>
        /// <param name="berthCode">Berth code (required).</param>
        /// <exception cref="ArgumentException">Thrown if parameters are null or empty.</exception>
        public Location(string terminalName, string berthCode)
        {
            if (string.IsNullOrWhiteSpace(terminalName))
                throw new ArgumentException("Terminal name is required.", nameof(terminalName));

            if (string.IsNullOrWhiteSpace(berthCode))
                throw new ArgumentException("Berth code is required.", nameof(berthCode));

            TerminalName = terminalName.Trim();
            BerthCode = berthCode.Trim();
        }

        /// <summary>
        /// Defines the components used for equality comparison.
        /// </summary>
        public IEnumerable<object?> GetEqualityComponents()
        {
            yield return TerminalName.ToLowerInvariant();
            yield return BerthCode.ToLowerInvariant();
        }

        /// <summary>
        /// Checks equality with another value object.
        /// </summary>
        public bool Equals(IValueObject? other)
        {
            return other is Location o && Equals(o);
        }

        /// <summary>
        /// Checks equality with another Location instance.
        /// </summary>
        public bool Equals(Location? other)
        {
            if (other is null) return false;

            using var thisValues = GetEqualityComponents().GetEnumerator();
            using var otherValues = other.GetEqualityComponents().GetEnumerator();

            while (thisValues.MoveNext() && otherValues.MoveNext())
            {
                var x = thisValues.Current;
                var y = otherValues.Current;

                if (x is null ^ y is null) return false;
                if (x is not null && !x.Equals(y)) return false;
            }

            return !thisValues.MoveNext() && !otherValues.MoveNext();
        }

        /// <summary>
        /// Compares this instance with another object.
        /// </summary>
        public override bool Equals(object? obj) => Equals(obj as IValueObject);

        /// <summary>
        /// Returns a hash code based on equality components.
        /// </summary>
        public override int GetHashCode() =>
            GetEqualityComponents().Aggregate(0, (hash, obj) => HashCode.Combine(hash, obj?.GetHashCode() ?? 0));

        /// <summary>
        /// Equality operator (==).
        /// </summary>
        public static bool operator ==(Location? left, Location? right) => Equals(left, right);

        /// <summary>
        /// Inequality operator (!=).
        /// </summary>
        public static bool operator !=(Location? left, Location? right) => !Equals(left, right);

        /// <summary>
        /// Returns a readable representation of the location.
        /// Format: "Terminal / Berth".
        /// </summary>
        public override string ToString() => $"{TerminalName} / {BerthCode}";
    }
}