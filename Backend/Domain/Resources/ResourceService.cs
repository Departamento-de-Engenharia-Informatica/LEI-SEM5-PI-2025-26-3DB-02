using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Application service for CRUD operations on <see cref="Resource"/> aggregates.
    /// Supports attaching qualifications via the <c>"qualifications"</c> array in the request:
    /// <code>
    /// "qualifications": [
    ///   { "id": "Q-RTG-OP", "description": "RTG Crane Operator" }
    /// ]
    /// </code>
    /// </summary>
    /// <remarks>
    /// <para><b>Invariants</b></para>
    /// <list type="bullet">
    ///   <item>
    ///     <description>
    ///     Every <see cref="Resource"/> must have at least one <see cref="Qualification"/>.
    ///     If none are provided (or resolvable), an <see cref="ArgumentException"/> is thrown
    ///     (mapped to HTTP 400 by the controller).
    ///     </description>
    ///   </item>
    /// </list>
    ///
    /// <para><b>Missing Qualification policy</b></para>
    /// If a qualification referenced by <c>id</c> does not exist, it is <i>auto-created</i> using
    /// the provided <c>description</c> when present; otherwise the <c>id</c> is reused as description.
    /// If you prefer strict validation, replace this auto-create behavior with a 400 response in the controller.
    /// </remarks>
    public sealed class ResourceService
    {
        private readonly IUnitOfWork _uow;
        private readonly IResourceRepository _resources;
        private readonly APBA_PortManagementDbContext _db;

        public ResourceService(IUnitOfWork uow, IResourceRepository resources, APBA_PortManagementDbContext db)
        {
            _uow = uow ?? throw new ArgumentNullException(nameof(uow));
            _resources = resources ?? throw new ArgumentNullException(nameof(resources));
            _db = db ?? throw new ArgumentNullException(nameof(db));
        }

        /// <summary>
        /// Returns all resources as DTOs. Qualifications are included by the repository using eager loading.
        /// </summary>
        public async Task<List<ResourceDto>> GetAllAsync()
            => (await _resources.GetAllAsync()).ToDtoList();

        /// <summary>
        /// Returns a resource by its ID as a DTO, or <c>null</c> if it does not exist.
        /// </summary>
        public async Task<ResourceDto?> GetByIdAsync(StringId<Resource> id)
            => (await _resources.GetByIdAsync(id))?.ToDto();

        /// <summary>
        /// Creates a new <see cref="Resource"/> and attaches qualifications from the DTO.
        /// Only the <c>qualifications</c> array is supported for qualification input.
        /// </summary>
        /// <exception cref="ArgumentException">
        /// Thrown when no qualifications are provided/resolved for the new resource.
        /// </exception>
        public async Task<ResourceDto> AddAsync(CreatingResourceDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            // Map DTO -> aggregate (no qualifications yet).
            var res = dto.FromCreatingDto();

            // Collect and attach qualifications from "qualifications".
            var attachedCount = 0;

            if (dto.Qualifications is { Count: > 0 })
            {
                foreach (var elem in dto.Qualifications)
                {
                    var parsed = TryParseQualificationElement(elem);
                    if (parsed is null) continue;

                    var (id, description) = parsed.Value;
                    var qId = new StringId<Qualification>(id);

                    var existing = await _db.Qualifications.FindAsync(qId);
                    if (existing is null)
                    {
                        // Auto-create if missing (policy).
                        var desc = string.IsNullOrWhiteSpace(description) ? id : description!.Trim();
                        var created = Qualification.Create(id, desc);
                        _db.Qualifications.Add(created);
                        res.AddQualification(created);
                        attachedCount++;
                    }
                    else
                    {
                        res.AddQualification(existing);
                        attachedCount++;
                    }
                }
            }

            // Enforce at least one qualification.
            if (attachedCount == 0)
                throw new ArgumentException("At least one qualification is required for a Resource.");

            // Persist aggregate + any newly created qualifications + join rows.
            await _resources.AddAsync(res);
            await _uow.CommitAsync();

            // Reload with navigations so the returned DTO is fully populated.
            var reloaded = await _resources.GetByIdAsync(res.Id);
            return (reloaded ?? res).ToDto();
        }

        /// <summary>
        /// Updates scalar/value-object fields of an existing <see cref="Resource"/>.
        /// This method does <b>not</b> modify qualifications.
        /// </summary>
        /// <returns>
        /// The updated resource as DTO, or <c>null</c> if no resource with the given ID exists.
        /// </returns>
        public async Task<ResourceDto?> UpdateAsync(StringId<Resource> id, ResourceDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var res = await _resources.GetByIdAsync(id); // includes Qualifications (per repository)
            if (res is null) return null;

            _resources.Attach(res);

            // Scalar/VO updates only; qualifications remain unchanged here.
            res.Update(dto);

            await _uow.CommitAsync();
            return res.ToDto();
        }

        /// <summary>
        /// Deletes a resource by ID and returns its DTO.
        /// </summary>
        /// <returns>
        /// The deleted resource as DTO, or <c>null</c> if it did not exist.
        /// </returns>
        public async Task<ResourceDto?> DeleteAsync(StringId<Resource> id)
        {
            var res = await _resources.GetByIdAsync(id);
            if (res is null) return null;

            _resources.Remove(res);
            await _uow.CommitAsync();
            return res.ToDto();
        }

        /// <summary>
        /// Parses a single element of the <c>qualifications</c> array.
        /// Accepts JSON objects with at least an <c>"id"</c> (case-insensitive) and
        /// an optional <c>"description"</c>. Returns <c>null</c> if parsing fails.
        /// </summary>
        private static (string id, string? description)? TryParseQualificationElement(JsonElement elem)
        {
            if (elem.ValueKind != JsonValueKind.Object) return null;

            string? id = null;
            string? description = null;

            foreach (var prop in elem.EnumerateObject())
            {
                var name = prop.Name;
                if (name.Equals("id", StringComparison.OrdinalIgnoreCase))
                {
                    if (prop.Value.ValueKind == JsonValueKind.String)
                        id = prop.Value.GetString();
                }
                else if (name.Equals("description", StringComparison.OrdinalIgnoreCase))
                {
                    if (prop.Value.ValueKind == JsonValueKind.String)
                        description = prop.Value.GetString();
                }
            }

            if (string.IsNullOrWhiteSpace(id)) return null;
            return (id.Trim(), description);
        }
    }
}
