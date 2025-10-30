using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.StorageAreas
{
    /// <summary>
    /// Data Transfer Object (DTO) representing a storage area.
    /// </summary>
    /// <remarks>
    /// Used to transfer storage area data between the domain and application layers.
    /// Includes identification, type, capacity, occupancy, location, optional notes, 
    /// and the list of docks associated with the storage area.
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
        public TeuCapacity MaximumCapacity { get; set; }

        /// <summary>
        /// The current TEU occupancy of the storage area.
        /// </summary>
        public TeuCapacity CurrentOccupancy { get; set; }

        /// <summary>
        /// Terminal name or berth code where the storage area is located.
        /// </summary>
        public Location Location { get; set; }

        /// <summary>
        /// Optional complementary information or notes about the storage area.
        /// </summary>
        public string? ComplementaryInformation { get; set; }

        /// <summary>
        /// List of docks associated with the storage area.
        /// If null, it means all docks in the port are considered.
        /// </summary>
        public List<DockDto> Docks { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="StorageAreaDto"/> class.
        /// </summary>
        /// <param name="id">Unique identifier of the storage area.</param>
        /// <param name="type">Type of the storage area (Yard or Warehouse).</param>
        /// <param name="maximumCapacity">Maximum TEU capacity.</param>
        /// <param name="currentOccupancy">Current TEU occupancy.</param>
        /// <param name="location">Location details (terminal name and berth code).</param>
        /// <param name="complementaryInformation">Optional complementary information.</param>
        /// <param name="docks">List of docks associated with the storage area.</param>
        public StorageAreaDto(
            string id,
            StorageType type,
            TeuCapacity maximumCapacity,
            TeuCapacity currentOccupancy,
            Location location,
            List<DockDto> docks,
            string? complementaryInformation = null)
        {
            Id = id;
            Type = type;
            MaximumCapacity = maximumCapacity;
            CurrentOccupancy = currentOccupancy;
            Location = location;
            ComplementaryInformation = complementaryInformation;
            Docks = docks;
        }
    }
}