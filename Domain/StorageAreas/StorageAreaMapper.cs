using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.VesselTypes;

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
                a.Docks?
                    .Select(dock => dock.ToDto())
                    .ToList()
                ?? [],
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
        public static StorageArea FromCreatingDto(this CreatingStorageAreaDto dto)
        {
            return StorageArea.Create(
                dto.Id,
                dto.Type,
                dto.MaximumCapacity,
                dto.CurrentOccupancy,
                dto.Location,
                dto.ComplementaryInformation
            );
        }

        /// <summary>
        /// Applies DTO changes to an existing domain entity.
        /// Validates that every referenced dock exists; otherwise throws.
        /// </summary>
        /// <exception cref="InvalidOperationException">
        /// Thrown when one or more docks do not exist.
        /// </exception>
        public static async Task UpdateAsync(
            this StorageArea a,
            StorageAreaDto dto,
            IDockRepository dockRepository,
            IVesselTypeRepository vesselTypeRepository)
        {
            ArgumentNullException.ThrowIfNull(a);
            ArgumentNullException.ThrowIfNull(dto);

            a.UpdateType(dto.Type);
            a.UpdateMaximumCapacity(dto.MaximumCapacity);
            a.UpdateOccupancy(dto.CurrentOccupancy);
            a.UpdateLocation(dto.Location);
            a.UpdateComplementaryInformation(dto.ComplementaryInformation);

            if (dto.Docks is not null)
            {
                // Obter IDs (deduplicados) das docas do DTO
                var dockIds = dto.Docks
                    .Select(d => d.Id) // assume DockDto tem string Id
                    .Where(id => !string.IsNullOrWhiteSpace(id))
                    .Select(id => new StringId<Dock>(id!))
                    .Distinct()
                    .ToList();

                var resolved = new List<Dock>(dockIds.Count);
                var missing = new List<string>();

                foreach (var did in dockIds)
                {
                    var dock = await dockRepository.GetByIdAsync(did);
                    if (dock is null) missing.Add(did.AsString());
                    else resolved.Add(dock);
                }

                if (missing.Count > 0)
                    throw new InvalidOperationException(
                        $"The following docks do not exist: {string.Join(", ", missing)}");

                // Substitui a lista de docas pela lista resolvida do repositório
                a.SetDocks(resolved);
            }
        }
    }
}