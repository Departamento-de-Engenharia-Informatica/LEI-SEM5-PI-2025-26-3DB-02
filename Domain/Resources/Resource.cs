using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Physical resource used in port operations (aggregate root).
    /// </summary>
    public sealed class Resource : IAggregateRoot<StringId<Resource>>
    {
        /// <summary>Strong-typed identifier.</summary>
        public StringId<Resource> Id { get; private set; }

        /// <summary>Resource kind (e.g., "CRANE", "TRUCK").</summary>
        public string Type { get; private set; }

        /// <summary>Available quantity.</summary>
        public int Quantity { get; private set; }

        /// <summary>Creates a new resource (validates invariants).</summary>
        public Resource(string type, int quantity)
        {
            if (string.IsNullOrWhiteSpace(type))
                throw new ArgumentException("Resource type cannot be empty.", nameof(type));
            if (quantity < 0)
                throw new ArgumentException("Quantity cannot be negative.", nameof(quantity));

            Id = new StringId<Resource>(Guid.NewGuid().ToString("N"));
            Type = type.Trim();
            Quantity = quantity;
        }

        /// <summary>EF Core parameterless constructor.</summary>
        private Resource() { }

        /// <summary>Updates mutable fields with validation.</summary>
        public void Update(string type, int quantity)
        {
            if (string.IsNullOrWhiteSpace(type))
                throw new ArgumentException("Resource type cannot be empty.", nameof(type));
            if (quantity < 0)
                throw new ArgumentException("Quantity cannot be negative.", nameof(quantity));

            Type = type.Trim();
            Quantity = quantity;
        }

        public override string ToString() => $"{Id.AsString()} | {Type} x{Quantity}";
    }
}