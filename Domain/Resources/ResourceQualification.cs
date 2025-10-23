using APBA_PortManagementAPI.Domain.Qualifications;
using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.Resources
{
    /// <summary>
    /// Explicit join entity for Resource <-> Qualification with composite PK (ResourceId, QualificationId).
    /// Public setters are intentional so EF can materialize/track without hacks.
    /// </summary>
    public sealed class ResourceQualification
    {
        public StringId<Resource> ResourceId { get; set; }
        public StringId<Qualification> QualificationId { get; set; }

        public Resource Resource { get; set; } = null!;
        public Qualification Qualification { get; set; } = null!;

        public ResourceQualification() { } // EF

        public ResourceQualification(StringId<Resource> resourceId, StringId<Qualification> qualificationId)
        {
            ResourceId = resourceId;
            QualificationId = qualificationId;
        }
    }
}