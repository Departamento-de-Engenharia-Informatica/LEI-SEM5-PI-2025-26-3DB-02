namespace APBA_PortManagementAPI.Domain.Resources.Dtos
{
    /// <summary>
    /// DTO used when creating a new resource.
    /// </summary>
    public class CreatingResourceDto
    {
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