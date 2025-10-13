using System;
using System.ComponentModel.DataAnnotations;

namespace APBA_PortManagementAPI.Domain.Resources
{
    public class Resource
    {
        [Key] // EF Core uses this as primary key
        public Guid Id { get; set; }

        /// <summary>
        /// Type of resource (e.g., "CRANE", "TRUCK")
        /// </summary>
        public string Type { get; set; } = null!;

        /// <summary>
        /// Quantity of this resource available
        /// </summary>
        public int Quantity { get; set; }

        // Parameterless constructor for EF Core
        public Resource() {}

        // Convenience constructor
        public Resource(string type, int quantity)
        {
            if (string.IsNullOrWhiteSpace(type))
                throw new ArgumentException("Resource type cannot be empty.", nameof(type));
            if (quantity < 0)
                throw new ArgumentException("Quantity cannot be negative.", nameof(quantity));

            Id = Guid.NewGuid();
            Type = type;
            Quantity = quantity;
        }
    }
}