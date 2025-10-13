using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.StorageAreas
{
    /// <summary>
    /// Storage Area aggregate root (e.g., yard or warehouse).
    /// - Identified by a strongly-typed string ID.
    /// - Tracks capacity and occupancy in TEUs.
    /// - Includes location and optional complementary info.
    /// </summary>
    public sealed class StorageArea : IAggregateRoot<StringId<StorageArea>>
    {
        /// <summary>Aggregate identifier.</summary>
        public StringId<StorageArea> Id { get; private set; }

        /// <summary>Type of storage area (YARD or WAREHOUSE).</summary>
        public StorageType Type { get; private set; }

        /// <summary>Maximum TEU capacity this storage area can hold.</summary>
        public TeuCapacity MaximumCapacity { get; private set; }

        /// <summary>Current TEU occupancy.</summary>
        public TeuCapacity CurrentOccupancy { get; private set; }

        /// <summary>Optional complementary info or notes.</summary>
        public string? ComplementaryInformation { get; private set; }

        /// <summary>Physical location of the storage area (terminal + berth).</summary>
        public Location Location { get; private set; }
        
        /// <summary>
        /// Creates a new StorageArea with all required values.
        /// </summary>
        public StorageArea(
            StringId<StorageArea> id,
            StorageType type,
            TeuCapacity maximumCapacity,
            TeuCapacity currentOccupancy,
            Location location,
            string? complementaryInformation = null)
        {
            Id = id ?? throw new ArgumentNullException(nameof(id));
            Type = type;
            MaximumCapacity = maximumCapacity ?? throw new ArgumentNullException(nameof(maximumCapacity));
            CurrentOccupancy = currentOccupancy ?? throw new ArgumentNullException(nameof(currentOccupancy));
            Location = location ?? throw new ArgumentNullException(nameof(location));
            ComplementaryInformation = string.IsNullOrWhiteSpace(complementaryInformation)
                ? null
                : complementaryInformation.Trim();

            EnsureOccupancyNotExceedingCapacity();
        }
        
        /// <summary>
        /// Initializes a new instance of the <see cref="StorageArea"/> class.
        /// Required by EF Core for ORM purposes.
        /// </summary>
        private StorageArea() { } // For ORM

        /// <summary>
        /// Factory method to create a new StorageArea from a raw string ID.
        /// </summary>
        public static StorageArea Create(
            string id,
            StorageType type,
            TeuCapacity maximumCapacity,
            TeuCapacity currentOccupancy,
            Location location,
            string? complementaryInformation = null)
            => new(
                new StringId<StorageArea>(id),
                type,
                maximumCapacity,
                currentOccupancy,
                location,
                complementaryInformation
            );

        // ---------------- Updates ----------------

        /// <summary>Updates the maximum capacity.</summary>
        public void UpdateMaximumCapacity(TeuCapacity newMax)
        {
            MaximumCapacity = newMax ?? throw new ArgumentNullException(nameof(newMax));
            EnsureOccupancyNotExceedingCapacity();
        }

        /// <summary>Updates the current occupancy.</summary>
        public void UpdateOccupancy(TeuCapacity newOcc)
        {
            CurrentOccupancy = newOcc ?? throw new ArgumentNullException(nameof(newOcc));
            EnsureOccupancyNotExceedingCapacity();
        }

        /// <summary>Updates the location.</summary>
        public void UpdateLocation(Location newLocation)
            => Location = newLocation ?? throw new ArgumentNullException(nameof(newLocation));

        /// <summary>Updates complementary information.</summary>
        public void UpdateComplementaryInformation(string? info)
            => ComplementaryInformation = string.IsNullOrWhiteSpace(info) ? null : info.Trim();

        /// <summary>Updates the storage type.</summary>
        public void UpdateType(StorageType newType)
            => Type = newType;
        
        // ---------------- Validation ----------------

        /// <summary>
        /// Ensures that occupancy is within valid bounds.
        /// </summary>
        private void EnsureOccupancyNotExceedingCapacity()
        {
            if (CurrentOccupancy.Capacity < 0)
                throw new InvalidOperationException("Occupancy cannot be negative.");
            if (CurrentOccupancy.Capacity > MaximumCapacity.Capacity)
                throw new InvalidOperationException("Occupancy cannot exceed maximum capacity.");
        }

        /// <summary>
        /// Returns a readable string representation of the storage area.
        /// </summary>
        public override string ToString()
            => $"{Id} [{Type}] - {Location} | {CurrentOccupancy} / {MaximumCapacity}";
    }
}