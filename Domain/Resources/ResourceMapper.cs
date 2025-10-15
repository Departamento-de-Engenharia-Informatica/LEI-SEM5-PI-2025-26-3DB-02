using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Maps between Resource domain objects and DTOs.
    /// Mirrors the mapping pattern used in DockMapper.
    /// </summary>
    public static class ResourceMapper
    { 
        /// <summary>
        /// Converts a Resource aggregate to a ResourceDto (read model).
        /// </summary>
        public static ResourceDto ToDto(this Resource r)
            => new ResourceDto
            {
                Id = r.Id.AsString(),
                Type = r.Type,
                Quantity = r.Quantity
            };

        /// <summary>
        /// Converts a sequence of Resource aggregates to a list of ResourceDto.
        /// </summary>
        public static List<ResourceDto> ToDtoList(this IEnumerable<Resource> resources)
            => resources.Select(ToDto).ToList();

        /// <summary>
        /// Creates a new Resource aggregate from a CreatingResourceDto.
        /// </summary>
        public static Resource FromCreatingDto(this CreatingResourceDto dto)
            => new Resource(dto.Type, dto.Quantity);

        /// <summary>
        /// Applies DTO changes to an existing Resource aggregate.
        /// </summary>
        public static void Update(this Resource r, ResourceDto dto)
        {
            // Use domain method to enforce invariants and keep setters private.
            r.Update(dto.Type, dto.Quantity);
        }

        /// <summary>
        /// Helper to build a strong-typed id from a plain string.
        /// Useful in services/controllers when converting route IDs.
        /// </summary>
        public static StringId<Resource> ToResourceId(this string id) => new StringId<Resource>(id);
    }
}