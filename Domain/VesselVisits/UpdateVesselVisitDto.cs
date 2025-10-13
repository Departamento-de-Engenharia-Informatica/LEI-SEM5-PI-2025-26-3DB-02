using System.Collections.Generic;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Data Transfer Object (DTO) used to update an existing Vessel Visit
    /// while its status is still <c>IN_PROGRESS</c>.
    /// </summary>
    public class UpdateVesselVisitDto
    {
        /// <summary>
        /// Optional operational notes or special requirements (e.g., reefer points, pilotage).
        /// </summary>
        public string? SpecialRequirements { get; }

        /// <summary>
        /// Updated captain name (optional).
        /// </summary>
        public PersonName? CaptainName { get; }

        /// <summary>
        /// Updated total number of crew members (optional).
        /// </summary>
        public int? CrewMembersNumber { get; }

        /// <summary>
        /// List of designated security officers (optional).
        /// </summary>
        public List<PersonName>? SecurityOfficers { get; }

        /// <summary>
        /// Updated list of cargo manifests (optional).
        /// </summary>
        public List<ManifestUpsert>? Manifests { get; }

        /// <summary>
        /// Initializes a new instance of the <see cref="UpdateVesselVisitDto"/> class.
        /// </summary>
        public UpdateVesselVisitDto(
            string? specialRequirements,
            PersonName? captainName,
            int? crewMembersNumber,
            List<PersonName>? securityOfficers,
            List<ManifestUpsert>? manifests)
        {
            SpecialRequirements = specialRequirements;
            CaptainName = captainName;
            CrewMembersNumber = crewMembersNumber;
            SecurityOfficers = securityOfficers;
            Manifests = manifests;
        }

        // -------- Nested Types --------

        /// <summary>
        /// Represents a simplified upsert structure for a Cargo Manifest.
        /// </summary>
        public class ManifestUpsert
        {
            /// <summary>Manifest identifier (maps to StringId&lt;CargoManifest&gt;).</summary>
            public string Id { get; }

            /// <summary>Manifest description.</summary>
            public string Description { get; }

            /// <summary>Cargo type (enum string value: GENERAL, REEFER, HAZMAT, DANGEROUS, etc.).</summary>
            public string CargoType { get; }

            /// <summary>List of containers in this manifest.</summary>
            public List<ContainerUpsert> Containers { get; }

            /// <summary>
            /// Initializes a new instance of the <see cref="ManifestUpsert"/> class.
            /// </summary>
            public ManifestUpsert(string id, string description, string cargoType, List<ContainerUpsert> containers)
            {
                Id = id;
                Description = description;
                CargoType = cargoType;
                Containers = containers ?? new List<ContainerUpsert>();
            }
        }

        /// <summary>
        /// Represents a simplified container structure for Cargo Manifest updates.
        /// </summary>
        public class ContainerUpsert
        {
            /// <summary>Container identifier (ISO-6346 format).</summary>
            public string Id { get; }

            /// <summary>Optional container description.</summary>
            public string? Description { get; }

            /// <summary>Optional position information: row, bay, and tier.</summary>
            public float? Row { get; }
            public float? Bay { get; }
            public float? Tier { get; }

            /// <summary>
            /// Initializes a new instance of the <see cref="ContainerUpsert"/> class.
            /// </summary>
            public ContainerUpsert(string id, string? description = null, float? row = null, float? bay = null, float? tier = null)
            {
                Id = id;
                Description = description;
                Row = row;
                Bay = bay;
                Tier = tier;
            }
        }

        /// <summary>
        /// Represents a simple first/last name structure for captain or officers.
        /// </summary>
        public class PersonName
        {
            public string FirstName { get; }
            public string LastName { get; }

            /// <summary>
            /// Initializes a new instance of the <see cref="PersonName"/> class.
            /// </summary>
            public PersonName(string firstName, string lastName)
            {
                FirstName = firstName;
                LastName = lastName;
            }
        }
    }
}
