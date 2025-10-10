using APBA_PortManagementAPI.Domain.Enums;

namespace APBA_PortManagementAPI.Domain.StorageAreas
{
    /// <summary>
    /// Data Transfer Object (DTO) used when creating a new storage area.
    /// </summary>
    /// <remarks>
    /// Represents the required data to define a storage area, including
    /// ID, type (yard or warehouse), capacity, occupancy, location, and optional information.
    /// </remarks>
    public class CreatingStorageAreaDto
    {
        /// <summary>
        /// Unique identifier of the storage area (e.g., "ST001").
        /// </summary>
        public string Id { get; }

        /// <summary>
        /// Type of storage area (e.g., Yard or Warehouse).
        /// </summary>
        public StorageType Type { get; }

        /// <summary>
        /// The maximum capacity of the storage area, expressed in TEUs.
        /// </summary>
        public float MaximumCapacity { get; }

        /// <summary>
        /// The current occupancy of the storage area, expressed in TEUs.
        /// </summary>
        public float CurrentOccupancy { get; }

        /// <summary>
        /// Terminal name or code where the storage area is located.
        /// </summary>
        public string Terminal { get; }

        /// <summary>
        /// Berth name or number associated with the storage area.
        /// </summary>
        public string Berth { get; }

        /// <summary>
        /// Optional complementary information or notes (e.g., “Under maintenance”).
        /// </summary>
        public string? ComplementaryInformation { get; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingStorageAreaDto"/> class.
        /// </summary>
        /// <param name="id">Unique identifier of the storage area.</param>
        /// <param name="type">Type of storage area (Yard or Warehouse).</param>
        /// <param name="maximumCapacity">Maximum capacity in TEUs.</param>
        /// <param name="currentOccupancy">Current occupancy in TEUs.</param>
        /// <param name="terminal">Terminal name or code.</param>
        /// <param name="berth">Berth name or number.</param>
        /// <param name="complementaryInformation">Optional complementary notes.</param>
        /// <exception cref="ArgumentNullException">
        /// Thrown if <paramref name="id"/>, <paramref name="terminal"/>, or <paramref name="berth"/> is null or whitespace.
        /// </exception>
        public CreatingStorageAreaDto(
            string id,
            StorageType type,
            float maximumCapacity,
            float currentOccupancy,
            string terminal,
            string berth,
            string? complementaryInformation = null)
        {
            if (string.IsNullOrWhiteSpace(id))
                throw new ArgumentNullException(nameof(id), "Storage area ID cannot be null or empty.");
            if (string.IsNullOrWhiteSpace(terminal))
                throw new ArgumentNullException(nameof(terminal), "Terminal cannot be null or empty.");
            if (string.IsNullOrWhiteSpace(berth))
                throw new ArgumentNullException(nameof(berth), "Berth cannot be null or empty.");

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