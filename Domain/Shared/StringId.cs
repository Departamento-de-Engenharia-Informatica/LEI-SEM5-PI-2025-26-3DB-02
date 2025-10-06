namespace APBA_PortManagementAPI.Domain.Shared
{
    /// <summary>
    /// Generic strongly-typed ID for any aggregate/entity.
    /// - Backed by a string
    /// - Inherits from EntityId
    /// - Can be reused for multiple domain objects
    /// </summary>
    /// <typeparam name="T">The aggregate/entity type this ID belongs to.</typeparam>
    public sealed class StringId<T> : EntityId
    {
        /// <summary>
        /// Protected parameterless constructor for ORM / EF Core.
        /// </summary>
        protected StringId() : base("UNKNOWN") { }

        /// <summary>
        /// Creates a new strongly-typed ID from a string value.
        /// </summary>
        /// <param name="value">The string identifier (must not be empty).</param>
        public StringId(string value) : base(value) { }

        /// <summary>
        /// Validates and normalizes the string when created from text.
        /// </summary>
        /// <param name="text">The raw ID text.</param>
        /// <returns>The normalized ID string.</returns>
        protected override object CreateFromString(string text)
        {
            if (string.IsNullOrWhiteSpace(text))
                throw new ArgumentException($"{typeof(T).Name} ID is required.", nameof(text));

            return text.Trim();
        }

        /// <summary>
        /// Returns the internal ID value as a string.
        /// </summary>
        public override string AsString() => (string)ObjValue;

        /// <summary>
        /// String representation (for logging, debugging, etc.).
        /// </summary>
        public override string ToString() => AsString();
    }
}