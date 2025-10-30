using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.StorageAreas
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
                a.Docks.Select(dock => dock.ToDto())
                    .ToList(),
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
            IDockRepository dockRepository)
        {
            ArgumentNullException.ThrowIfNull(a);
            ArgumentNullException.ThrowIfNull(dto);
            
            a.UpdateType(dto.Type);
            a.UpdateMaximumCapacity(dto.MaximumCapacity);
            a.UpdateOccupancy(dto.CurrentOccupancy);
            a.UpdateLocation(dto.Location);
            a.UpdateComplementaryInformation(dto.ComplementaryInformation);

            var targetIds = dto.Docks
                .Select(d => d.Id)
                .Where(id => !string.IsNullOrWhiteSpace(id))
                .Select(id => id!.Trim())
                .Distinct(StringComparer.Ordinal)
                .ToList();

            if (targetIds.Count == 0)
            {
                a.Docks.Clear();            
                return;
            }

            var resolved = new List<Dock>(targetIds.Count);
            var missing  = new List<string>();

            foreach (var id in targetIds)
            {
                var dock = await dockRepository.GetDockIdAsync(new StringId<Dock>(id));
                if (dock is null) missing.Add(id);
                else resolved.Add(dock);
            }

            if (missing.Count > 0)
                throw new InvalidOperationException($"The following docks do not exist: {string.Join(", ", missing)}");


            var targetSet  = targetIds.ToHashSet(StringComparer.Ordinal);
            a.Docks.RemoveAll(d => !targetSet.Contains(d.Id.AsString()));
            
            var currentSet = a.Docks.Select(d => d.Id.AsString()).ToHashSet(StringComparer.Ordinal);
            foreach (var d in resolved.Where(d => !currentSet.Contains(d.Id.AsString())))
                a.AddDock(d);
        }
    }
}