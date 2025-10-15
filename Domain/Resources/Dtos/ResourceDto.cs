namespace APBA_PortManagementAPI.Domain.Resources.Dtos
{
    /// <summary>
    /// DTO representing a resource entity for read and update operations.
    /// </summary>
    public class ResourceDto
    {
        /// <summary>
        /// Unique identifier of the resource.
        /// Stored as a string because the domain uses a strongly-typed StringId.
        /// </summary>
        public string Id { get; set; } = null!;

        /// <summary>
        /// Type of resource (e.g., "CRANE", "TRUCK").
        /// </summary>
        public string Type { get; set; } = null!;

        /// <summary>
        /// Quantity of this resource available.
        /// </summary>
        public int Quantity { get; set; }
    }
}