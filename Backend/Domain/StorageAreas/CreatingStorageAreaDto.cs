using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.StorageAreas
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
        public TeuCapacity MaximumCapacity { get; }

        /// <summary>
        /// The current occupancy of the storage area, expressed in TEUs.
        /// </summary>
        public TeuCapacity CurrentOccupancy { get; }

        /// <summary>
        /// Terminal name or berth code where the storage area is located.
        /// </summary>
        public Location Location { get; }

        /// <summary>
        /// Optional complementary information or notes (e.g., “Under maintenance”).
        /// </summary>
        public string? ComplementaryInformation { get; }

        /// <summary>
        /// List of docks that are associated with this storage area.
        /// If null, it means all docks in the port are associated.
        /// </summary>
        public List<DockDto>? Docks { get; }
        
        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingStorageAreaDto"/> class.
        /// </summary>
        /// <param name="id">Unique identifier of the storage area.</param>
        /// <param name="type">Type of storage area (Yard or Warehouse).</param>
        /// <param name="maximumCapacity">Maximum capacity in TEUs.</param>
        /// <param name="currentOccupancy">Current occupancy in TEUs.</param>
        /// <param name="location">Location of the storage area.</param>
        /// <param name="complementaryInformation">Optional complementary notes.</param>
        /// <param name="docks">List of docks associated with the storage area.</param>
        /// <exception cref="ArgumentNullException">
        /// Thrown if <paramref name="id"/> or <paramref name="docks"/> is null or empty.
        /// </exception>
        public CreatingStorageAreaDto(
            string id,
            StorageType type,
            TeuCapacity maximumCapacity,
            TeuCapacity currentOccupancy,
            Location location,
            List<DockDto>? docks = null,
            string? complementaryInformation = null)
        {
            if (string.IsNullOrWhiteSpace(id))
                throw new ArgumentNullException(nameof(id), "Storage area ID cannot be null or empty.");

            Id = id;
            Type = type;
            MaximumCapacity = maximumCapacity;
            CurrentOccupancy = currentOccupancy;
            Location = location;
            Docks = docks ?? [];
            ComplementaryInformation = complementaryInformation;
        }
    }
}