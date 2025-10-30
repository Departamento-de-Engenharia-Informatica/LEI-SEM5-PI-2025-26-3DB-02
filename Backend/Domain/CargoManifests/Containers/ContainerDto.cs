namespace APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers
{
    /// <summary>
    /// DTO representing a single shipping container and its physical location.
    /// </summary>
    public class ContainerDto
    {
        /// <summary>
        /// Container ID (ISO 6346 standard, e.g. "MSCU6639871").
        /// </summary>
        public string Id { get; set; }

        /// <summary>
        /// Optional description of the container contents or purpose.
        /// </summary>
        public string? Description { get; set; }

        /// <summary>
        /// Physical 3D space where the container is placed.
        /// </summary>
        public ContainerSpaceDto Space { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="ContainerDto"/> class.
        /// </summary>
        /// <param name="id"></param>
        /// <param name="description"></param>
        /// <param name="space"></param>
        public ContainerDto(string id, string? description, ContainerSpaceDto space)
        {
            Id = id;
            Description = description;
            Space = space;
        }
    }
}