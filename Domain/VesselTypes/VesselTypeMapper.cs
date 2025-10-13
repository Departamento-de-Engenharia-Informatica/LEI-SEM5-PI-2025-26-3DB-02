namespace APBA_PortManagementAPI.Domain.VesselTypes
{
    /// <summary>
    /// Maps between VesselType domain objects and their DTOs.
    /// </summary>
    public static class VesselTypeMapper
    {
        // Domain -> DTO
        
        /// <summary>
        /// Converts a VesselType to a VesselTypeDto.
        /// </summary>
        public static VesselTypeDto ToDto(this VesselType v) =>
            new(v.Id, v.Description, v.Dimension, v.MaxCapacity);

        /// <summary>
        /// Converts a list of VesselType to a list of VesselTypeDto.
        /// </summary>
        public static List<VesselTypeDto> ToDtoList(this IEnumerable<VesselType> list) =>
            list.Select(ToDto).ToList();

        // DTO -> Domain (creating)
        
        /// <summary>
        /// Creates a VesselType from a CreatingVesselTypeDto.
        /// </summary>
        public static VesselType FromCreatingDto(this CreatingVesselTypeDto dto) =>
            VesselType.Create(dto.Id, dto.Description, dto.Dimension, dto.MaxCapacity);

        /// <summary>
        /// Updates a VesselType using data from a VesselTypeDto.
        /// </summary>
        public static void Update(this VesselType v, VesselTypeDto dto)
        {
            v.UpdateDescription(dto.Description);
            v.UpdateDimension(dto.Dimension);
            v.UpdateMaxCapacity(dto.MaxCapacity);
        }
    }
}
