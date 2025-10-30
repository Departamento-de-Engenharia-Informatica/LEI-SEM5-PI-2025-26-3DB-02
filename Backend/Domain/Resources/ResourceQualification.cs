using APBA_PortManagementAPI.Backend.Domain.Qualifications;
using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Domain.Resources
{
    /// <summary>
    /// Explicit join entity for the many-to-many association between
    /// <see cref="Resource"/> and <see cref="Qualification"/>.
    /// Uses a composite primary key: (<see cref="ResourceId"/>, <see cref="QualificationId"/>).
    /// </summary>
    /// <remarks>
    /// Public setters are intentional to allow EF Core to materialize and track the entity.
    /// Navigation properties are provided for convenience but the collection side is configured
    /// on <see cref="Resource"/> (see EF configuration).
    /// </remarks>
    public sealed class ResourceQualification
    {
        /// <summary>FK to the <see cref="Resource"/> aggregate (part of the composite key).</summary>
        public StringId<Resource> ResourceId { get; set; }

        /// <summary>FK to the <see cref="Qualification"/> aggregate (part of the composite key).</summary>
        public StringId<Qualification> QualificationId { get; set; }

        /// <summary>Navigation to the <see cref="Resource"/> entity.</summary>
        public Resource Resource { get; set; } = null!;

        /// <summary>Navigation to the <see cref="Qualification"/> entity.</summary>
        public Qualification Qualification { get; set; } = null!;

        /// <summary>Parameterless constructor required by EF Core.</summary>
        public ResourceQualification() { }

        /// <summary>
        /// Creates a new join entity linking a <see cref="Resource"/> to a <see cref="Qualification"/>.
        /// </summary>
        public ResourceQualification(StringId<Resource> resourceId, StringId<Qualification> qualificationId)
        {
            ResourceId = resourceId;
            QualificationId = qualificationId;
        }
    }
}