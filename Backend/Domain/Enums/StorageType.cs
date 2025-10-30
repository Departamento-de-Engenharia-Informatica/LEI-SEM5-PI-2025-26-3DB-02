namespace APBA_PortManagementAPI.Backend.Domain.Enums
{
    /// <summary>
    /// Represents the type of storage area inside the port.
    /// This enum is used to classify and distinguish between
    /// different kinds of storage zones available for containers or cargo.
    /// </summary>
    public enum StorageType
    {
        /// <summary>
        /// Yard storage area — typically an open space used for storing
        /// containerized cargo, often directly accessible by trucks or cranes.
        /// </summary>
        Yard,

        /// <summary>
        /// Warehouse storage area — usually a covered facility used for
        /// storing goods that require protection from weather or special handling.
        /// </summary>
        Warehouse
    }
}