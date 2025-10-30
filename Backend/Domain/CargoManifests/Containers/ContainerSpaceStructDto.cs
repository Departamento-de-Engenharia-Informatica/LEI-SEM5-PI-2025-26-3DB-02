namespace APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers
{
    /// <summary>
    /// DTO representing the 3D spatial location (row, bay, tier) of a container.
    /// </summary>
    public class ContainerSpaceDto
    {
        /// <summary>
        /// Row (width coordinate).
        /// </summary>
        public int Row { get; set; }

        /// <summary>
        /// Bay (length coordinate).
        /// </summary>
        public int Bay { get; set; }

        /// <summary>
        /// Tier (height coordinate).
        /// </summary>
        public int Tier { get; set; }
        
        /// <summary>
        /// Initializes a new instance of the <see cref="ContainerSpaceDto"/> class.
        /// </summary>
        /// <param name="row"></param>
        /// <param name="bay"></param>
        /// <param name="tier"></param>
        public ContainerSpaceDto(int row, int bay, int tier)
        {
            Row = row;
            Bay = bay;
            Tier = tier;
        }
    }
}