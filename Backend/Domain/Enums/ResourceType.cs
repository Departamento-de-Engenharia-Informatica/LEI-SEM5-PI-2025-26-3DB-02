namespace APBA_PortManagementAPI.Backend.Domain.Enums
{
    /// <summary>
    /// Represents the main categories of port operational resources.
    /// Used to classify physical assets like cranes, trucks, and tractors.
    /// </summary>
    public enum ResourceType
    {
        /// <summary>
        /// Ship-to-Shore (STS) crane — large crane used to load/unload containers between vessels and shore.
        /// </summary>
        STS_Crane,

        /// <summary>
        /// Yard crane — equipment used to move and stack containers within the yard area.
        /// </summary>
        Yard_Crane,

        /// <summary>
        /// Truck — vehicle used to transport containers within or between terminals.
        /// </summary>
        Truck,

        /// <summary>
        /// Terminal tractor — vehicle designed to move semi-trailers or containers around the port terminal.
        /// </summary>
        Terminal_Tractor,

        /// <summary>
        /// Other — any other resource type not covered by the main categories.
        /// </summary>
        Other
    }
}