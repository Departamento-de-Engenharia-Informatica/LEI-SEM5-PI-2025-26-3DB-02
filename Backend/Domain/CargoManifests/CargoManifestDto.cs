using APBA_PortManagementAPI.Backend.Domain.CargoManifests.Containers;
using APBA_PortManagementAPI.Backend.Domain.Enums;

namespace APBA_PortManagementAPI.Backend.Domain.CargoManifests
{
    /// <summary>
    /// Detailed Cargo Manifest DTO used for API responses and updates.
    /// Represents the manifest information and its containers.
    /// </summary>
    public class CargoManifestDto
    {
        /// <summary>Manifest ID (StringId&lt;CargoManifest&gt; as string).</summary>
        public string Id { get; set; }

        /// <summary>Human-readable description of the cargo manifest.</summary>
        public string Description { get; set; }

        /// <summary>Type of cargo (General, Dangerous, Hazmat, etc.).</summary>
        public CargoType CargoType { get; set; }

        /// <summary>List of containers belonging to this manifest.</summary>
        public List<ContainerDto> Containers { get; set; } = new();

        /// <summary>True if manifest contains dangerous or hazardous cargo.</summary>
        public bool IsDangerousOrHazardous =>
            CargoType is CargoType.Dangerous or CargoType.Hazmat;

        /// <summary>
        /// Initializes a new instance of the <see cref="CargoManifestDto"/> class.
        /// </summary>
        /// <param name="id"></param>
        /// <param name="description"></param>
        /// <param name="cargoType"></param>
        /// <param name="containers"></param>
        public CargoManifestDto(
            string id,
            string description,
            CargoType cargoType,
            List<ContainerDto>? containers = null)
        {
            Id = id;
            Description = description;
            CargoType = cargoType;
            Containers = containers ?? new();
        }
    }
}