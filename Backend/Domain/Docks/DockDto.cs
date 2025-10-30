using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Backend.Domain.Docks
{
    /// <summary>
    /// Read model representing a Dock as exposed by the API.
    /// </summary>
    public class DockDto
    {
        /// <summary>Dock identifier (StringId&lt;Dock&gt; string form).</summary>
        public string Id { get; set; } = default!;

        /// <summary>Dock name value object.</summary>
        public Name Name { get; set; } = default!;

        /// <summary>Berth length in meters.</summary>
        public float LengthM { get; set; }

        /// <summary>Water depth at berth in meters.</summary>
        public float DepthM { get; set; }

        /// <summary>Maximum permitted draft in meters.</summary>
        public float MaxDraftM { get; set; }

        /// <summary>Terminal and berth code/name.</summary>
        public Location Location { get; set; } = default!;

        /// <summary>Operational availability state.</summary>
        public AvailabilityType Availability { get; set; }

        /// <summary>Optional planned unavailability window.</summary>
        public UnavailabilityWindowDto? Unavailability { get; set; }

        /// <summary>
        /// Resources assigned to this dock (never null; empty list when none).
        /// </summary>
        public List<ResourceDto> Resources { get; set; } = new();

        /// <summary>
        /// Vessel types this dock can accommodate (never null; empty list when none).
        /// </summary>
        public List<VesselTypeDto> AllowedVesselTypes { get; set; } = new();

        /// <summary>
        /// Parameterless constructor required by model binding (e.g., for PUT requests).
        /// </summary>
        public DockDto() { }

        /// <summary>
        /// Convenience constructor for manual mapping.
        /// </summary>
        /// <param name="id">Dock identifier (StringId&lt;Dock&gt; string form).</param>
        /// <param name="name">Dock name.</param>
        /// <param name="lengthM">Berth length in meters.</param>
        /// <param name="depthM">Water depth at berth in meters.</param>
        /// <param name="maxDraftM">Maximum permitted draft in meters.</param>
        /// <param name="location">Terminal and berth.</param>
        /// <param name="availability">Operational availability state.</param>
        /// <param name="unavailability">Optional planned unavailability window.</param>
        /// <param name="resources">Optional list of resources to attach (null becomes empty list).</param>
        /// <param name="allowedVesselTypes">Optional list of allowed vessel types (null becomes empty list).</param>
        public DockDto(
            string id,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location,
            AvailabilityType availability,
            UnavailabilityWindowDto? unavailability,
            List<ResourceDto>? resources,
            List<VesselTypeDto>? allowedVesselTypes)
        {
            Id = id;
            Name = name;
            LengthM = lengthM;
            DepthM = depthM;
            MaxDraftM = maxDraftM;
            Location = location;
            Availability = availability;
            Unavailability = unavailability;
            Resources = resources ?? new();
            AllowedVesselTypes = allowedVesselTypes ?? new();
        }
    }
}
