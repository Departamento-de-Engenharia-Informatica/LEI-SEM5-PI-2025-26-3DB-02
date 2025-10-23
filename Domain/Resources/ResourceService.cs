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
    /// Application service for Resource CRUD.
    /// Supports attaching qualifications via:
    ///   "qualifications": [{ "id": "...", "description": "..." }, ...]
    ///
    /// Rules:
    /// - A Resource MUST have at least one Qualification. If none are provided or resolved,
    ///   an ArgumentException is thrown (mapped to 400 in the Controller).
    ///
    /// Policy for missing Qualification entities (by ID):
    /// - Auto-create if not found, using "description" when provided; otherwise, the ID is used as description.
    ///   If you prefer strict validation, replace auto-create with a 400 Bad Request in the controller.
    /// </summary>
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

        /// <summary>Returns all resources as DTOs (includes qualifications via repository Include).</summary>
        public async Task<List<ResourceDto>> GetAllAsync()
            => (await _resources.GetAllAsync()).ToDtoList();

        /// <summary>Returns a resource by its ID as DTO (or null if not found).</summary>
        public async Task<ResourceDto?> GetByIdAsync(StringId<Resource> id)
            => (await _resources.GetByIdAsync(id))?.ToDto();

        /// <summary>
        /// Creates a Resource and attaches qualifications from the DTO (required).
        /// Only "qualifications" (array of objects) is supported.
        /// </summary>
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

            // Enforce at least one qualification
            if (attachedCount == 0)
                throw new ArgumentException("At least one qualification is required for a Resource.");

            // Persist everything (resource + any new qualifications + join rows).
            await _resources.AddAsync(res);
            await _uow.CommitAsync();

            // Reload with navigations to ensure the DTO comes back populated.
            var reloaded = await _resources.GetByIdAsync(res.Id);
            return (reloaded ?? res).ToDto();
        }

        /// <summary>
        /// Updates scalar/value-object fields of a Resource. Does not change qualifications.
        /// Consider adding dedicated endpoints for qualification management if needed.
        /// </summary>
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

        /// <summary>Deletes a Resource and returns its DTO (or null if not found).</summary>
        public async Task<ResourceDto?> DeleteAsync(StringId<Resource> id)
        {
            var res = await _resources.GetByIdAsync(id);
            if (res is null) return null;

            _resources.Remove(res);
            await _uow.CommitAsync();
            return res.ToDto();
        }

        /// <summary>
        /// Parses one element of the "qualifications" array.
        /// Accepts objects with at least an "id" property (case-insensitive), and
        /// optionally a "description" property. Returns null if parsing fails.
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
