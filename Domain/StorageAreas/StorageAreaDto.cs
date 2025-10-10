using APBA_PortManagementAPI.Domain.Enums;

namespace APBA_PortManagementAPI.Domain.StorageAreas
{
    /// <summary>
    /// Data Transfer Object (DTO) representing a storage area.
    /// </summary>
    /// <remarks>
    /// Used to transfer storage area data between the domain and application layers.
    /// Includes identification, type, capacity, occupancy, location, and optional notes.
    /// </remarks>
    public class StorageAreaDto
    {
        /// <summary>
        /// Unique identifier of the storage area (e.g., "ST001").
        /// </summary>
        public string Id { get; set; }

        /// <summary>
        /// Type of the storage area (e.g., Yard or Warehouse).
        /// </summary>
        public StorageType Type { get; set; }

        /// <summary>
        /// The maximum TEU capacity that the storage area can hold.
        /// </summary>
        public float MaximumCapacity { get; set; }

        /// <summary>
        /// The current TEU occupancy of the storage area.
        /// </summary>
        public float CurrentOccupancy { get; set; }

        /// <summary>
        /// Terminal name or code where the storage area is located.
        /// </summary>
        public string Terminal { get; set; }

        /// <summary>
        /// Berth name or number associated with this storage area.
        /// </summary>
        public string Berth { get; set; }

        /// <summary>
        /// Optional complementary information or notes about the storage area.
        /// </summary>
        public string? ComplementaryInformation { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="StorageAreaDto"/> class.
        /// </summary>
        /// <param name="id">Unique identifier of the storage area.</param>
        /// <param name="type">Type of the storage area (Yard or Warehouse).</param>
        /// <param name="maximumCapacity">Maximum TEU capacity.</param>
        /// <param name="currentOccupancy">Current TEU occupancy.</param>
        /// <param name="terminal">Terminal name or code.</param>
        /// <param name="berth">Berth name or number.</param>
        /// <param name="complementaryInformation">Optional complementary information.</param>
        public StorageAreaDto(
            string id,
            StorageType type,
            float maximumCapacity,
            float currentOccupancy,
            string terminal,
            string berth,
            string? complementaryInformation = null)
        {
            Id = id;
            Type = type;
            MaximumCapacity = maximumCapacity;
            CurrentOccupancy = currentOccupancy;
            Terminal = terminal;
            Berth = berth;
            ComplementaryInformation = complementaryInformation;
        }
    }
}
