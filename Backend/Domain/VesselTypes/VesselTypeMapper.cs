namespace APBA_PortManagementAPI.Backend.Domain.VesselTypes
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

        /// <summary>
        /// Resolves an existing VesselType by ID. Optionally updates its fields from the DTO.
        /// Throws if the ID does not exist.
        /// </summary>
        public static async Task<VesselType> ToDomainAsync(
            this VesselTypeDto dto,
            IVesselTypeRepository repository,
            bool updateFields = false)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var vt = await repository.GetByIdAsync(dto.Id);
            if (vt is null)
                throw new InvalidOperationException($"VesselType '{dto.Id}' not found.");

            if (updateFields)
                vt.Update(dto);

            return vt;
        }

        /// <summary>
        /// Resolves a list of VesselType entities from a list of DTOs (distinct by ID).
        /// Optionally updates fields in each resolved entity.
        /// Throws if any ID is missing.
        /// </summary>
        public static async Task<List<VesselType>> ToDomainListAsync(
            this IEnumerable<VesselTypeDto> dtos,
            IVesselTypeRepository repository,
            bool updateFields = false)
        {
            var vesselTypeDtos = dtos.ToList();
            var ids = vesselTypeDtos
                .Where(d => !string.IsNullOrWhiteSpace(d.Id.EntityID))
                .Select(d => d.Id)
                .Distinct()
                .ToList();
            
            var result = new List<VesselType>(ids.Count);
            foreach (var id in ids)
            {
                var vt = await repository.GetByIdAsync(id);
                if (vt is null)
                    throw new InvalidOperationException($"VesselType '{id}' not found.");
                
                if (updateFields)
                {
                    var dto = vesselTypeDtos.First(d => d.Id == id);
                    vt.Update(dto);
                }

                result.Add(vt);
            }

            return result;
        }
    }
}
