namespace APBA_PortManagementAPI.Domain.StorageAreas
{
    /// <summary>
    /// Maps between StorageArea domain objects and DTOs.
    /// </summary>
    public static class StorageAreaMapper
    {
        // Domain -> DTO
        
        /// <summary>
        /// Converts a StorageArea to a StorageAreaDto.
        /// </summary>
        public static StorageAreaDto ToDto(this StorageArea a) =>
            new(
                a.Id.AsString(),
                a.Type,
                a.MaximumCapacity,
                a.CurrentOccupancy,
                a.Location,
                a.ComplementaryInformation
            );
        
        /// <summary>
        /// Converts a list of StorageArea to a list of StorageAreaDto.
        /// </summary>
        public static List<StorageAreaDto> ToDtoList(this IEnumerable<StorageArea> list) =>
            list.Select(ToDto).ToList();

        // DTO -> Domain (creating)
        
        /// <summary>
        /// Creates a StorageArea from a CreatingStorageAreaDto.
        /// </summary>
        public static StorageArea FromCreatingDto(this CreatingStorageAreaDto dto) =>
            StorageArea.Create(
                dto.Id,
                dto.Type,
                dto.MaximumCapacity,
                dto.CurrentOccupancy,
                dto.Location,
                dto.ComplementaryInformation
            );

        /// <summary>
        /// Applies DTO changes to an existing domain entity.
        /// </summary>
        public static void Update(this StorageArea a, StorageAreaDto dto)
        {
            a.UpdateType(dto.Type);
            a.UpdateMaximumCapacity(dto.MaximumCapacity);
            a.UpdateOccupancy(dto.CurrentOccupancy);
            a.UpdateLocation(dto.Location);
            a.UpdateComplementaryInformation(dto.ComplementaryInformation);
        }
    }
}