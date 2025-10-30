using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.Qualifications
{
    
    /// <summary>
    /// Maps between Qualification domain objects and their DTOs.
    /// </summary>
    public static class QualificationMapper
    {
        // ---------------- Domain -> DTO ----------------
        
        /// <summary>
        /// Converts a Qualification entity to a QualificationDto.
        /// </summary>
        /// <param name="q"></param>
        /// <returns></returns>
        public static QualificationDto ToDto(this Qualification q)
            => new(q.Id.EntityID, q.Description);
        
        /// <summary>
        /// Converts a list/sequence of Qualification entities to DTOs.
        /// </summary>
        /// <param name="list"></param>
        /// <returns></returns>
        public static List<QualificationDto> ToDtoList(this IEnumerable<Qualification> list)
            => list.Select(ToDto).ToList();
        
        // ---------------- DTO -> Domain (creating) ----------------
        
        /// <summary>
        /// Creates a new Qualification from a CreatingQualificationDto.
        /// Uses a generated string ID (default: Guid.NewGuid().ToString()).
        /// You can inject a custom idFactory in tests.
        /// </summary>
        /// <param name="dto"></param>
        /// <param name="idFactory"></param>
        /// <returns></returns>
        public static Qualification FromCreatingDto(this CreatingQualificationDto dto, Func<string>? idFactory = null)
        {
            ArgumentNullException.ThrowIfNull(dto);
            var newId = (idFactory ?? (() => Guid.NewGuid().ToString()))();
            return Qualification.Create(newId, dto.Description);
        }
        
        // ---------------- DTO -> Domain (resolving existing) ----------------
        
        /// <summary>
        /// Resolves an existing Qualification by ID from the repository.
        /// Optionally applies updates (description) from the DTO.
        /// Throws if the ID does not exist.
        /// </summary>
        /// <param name="dto"></param>
        /// <param name="repository"></param>
        /// <param name="updateFields"></param>
        /// <returns></returns>
        /// <exception cref="InvalidOperationException"></exception>
        public static async Task<Qualification> ToDomainAsync(this QualificationDto dto, IQualificationRepository repository, 
            bool updateFields = false)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var q = await repository.GetByIdAsync(new StringId<Qualification>(dto.Id));
            if (q is null)
                throw new InvalidOperationException($"Qualification '{dto.Id}' not found.");

            if (updateFields)
                q.Update(dto); // reuse the Update extension below

            return q;
        }
        
        /// <summary>
        /// Resolves several qualifications from DTOs (distinct by ID).
        /// Throws if any ID is missing.
        /// </summary>
        /// <param name="dtos"></param>
        /// <param name="repository"></param>
        /// <param name="updateFields"></param>
        /// <returns></returns>
        /// <exception cref="InvalidOperationException"></exception>
        public static async Task<List<Qualification>> ToDomainListAsync(this IEnumerable<QualificationDto> dtos, 
            IQualificationRepository repository, bool updateFields = false)
        {
            var dtoList = dtos?.ToList() ?? new List<QualificationDto>();
            var ids = dtoList
                .Where(d => !string.IsNullOrWhiteSpace(d.Id))
                .Select(d => d.Id)
                .Distinct()
                .ToList();

            var result = new List<Qualification>(ids.Count);
            foreach (var id in ids)
            {
                var q = await repository.GetByIdAsync(new StringId<Qualification>(id));
                if (q is null)
                    throw new InvalidOperationException($"Qualification '{id}' not found.");

                if (updateFields)
                {
                    var dto = dtoList.First(d => d.Id == id);
                    q.Update(dto);
                }

                result.Add(q);
            }

            return result;
        }
        
        
        // ---------------- Domain updates from DTO ----------------
        
        /// <summary>
        /// Applies DTO data to an existing Qualification.
        /// (Only Description is updatable; ID must match.)
        /// </summary>
        /// <param name="q"></param>
        /// <param name="dto"></param>
        /// <exception cref="InvalidOperationException"></exception>
        public static void Update(this Qualification q, QualificationDto dto)
        {
            ArgumentNullException.ThrowIfNull(q);
            ArgumentNullException.ThrowIfNull(dto);

            if (!string.Equals(q.Id.EntityID, dto.Id, StringComparison.Ordinal))
                throw new InvalidOperationException("Cannot change Qualification ID.");

            q.UpdateDescription(dto.Description);
        }
    }

}