using System.Reflection;

namespace APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers
{
    /// <summary>
    /// Maps between Container domain objects and DTOs.
    /// </summary>
    public static class ContainerMapper
    {
        // ------------- Domain -> DTO -------------

        /// <summary>
        /// Converts a Container to a ContainerDto.
        /// </summary>
        public static ContainerDto ToDto(this Container c)
        {
            var description = GetPrivateDescription(c);

            return new ContainerDto(
                id: c.Id.AsString(),
                description: description,
                space:c.Space.ToDto()
            );
        }

        /// <summary>
        /// Converts a list of Container to a list of ContainerDto.
        /// </summary>
        public static List<ContainerDto> ToDtoList(this IEnumerable<Container> containers) =>
            containers.Select(ToDto).ToList();

        // ------------- Apply updates -------------

        /// <summary>
        /// Applies DTO changes to an existing Container entity.
        /// </summary>
        public static void Update(this Container c, ContainerDto dto)
        {
            ArgumentNullException.ThrowIfNull(c);
            ArgumentNullException.ThrowIfNull(dto);

            c.UpdateDescription(dto.Description);
            c.UpdateSpace(dto.Space.ToValueObject());
        }

        // ------------- Value Object helpers -------------

        /// <summary>
        /// Converts ContainerSpaceStruct to DTO.
        /// </summary>
        public static ContainerSpaceDto ToDto(this ContainerSpaceStruct s) =>
            new((int)s.Row,(int)s.Bay,(int)s.Tier);

        /// <summary>
        /// Converts ContainerSpaceDto to value object.
        /// </summary>
        public static ContainerSpaceStruct ToValueObject(this ContainerSpaceDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);
            return new ContainerSpaceStruct(dto.Row, dto.Bay, dto.Tier);
        }

        // ------------- Private helpers -------------
        
        private static string? GetPrivateDescription(Container c)
        {
            var prop = typeof(Container).GetProperty("Description",
                BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public);

            if (prop is not null)
                return prop.GetValue(c) as string;
            
            var field = typeof(Container).GetField("_description",
                BindingFlags.Instance | BindingFlags.NonPublic);

            return field?.GetValue(c) as string;
        }
    }
}
