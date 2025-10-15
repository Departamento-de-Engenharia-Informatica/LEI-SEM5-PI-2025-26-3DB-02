using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Docks
{
    /// <summary>
    /// Read model that represents a dock as exposed by the API.
    /// </summary>
    public class DockDto
    {
        /// <summary>Dock identifier (StringId&lt;Dock&gt; string).</summary>
        public string Id { get; set; }

        /// <summary>Dock name.</summary>
        public Name Name { get; set; }

        /// <summary>Dock length in meters.</summary>
        public float LengthM { get; set; }

        /// <summary>Water depth at the berth in meters.</summary>
        public float DepthM { get; set; }

        /// <summary>Maximum allowed draft in meters.</summary>
        public float MaxDraftM { get; set; }

        /// <summary>Location of the Dock.</summary>
        public Location Location { get; set; }

        /// <summary>Current availability of the dock.</summary>
        public AvailabilityType Availability { get; set; }

        /// <summary>Optional planned unavailability window.</summary>
        public UnavailabilityWindowDto? Unavailability { get; set; }

        /// <summary>Resources available at the dock (e.g., cranes, trucks).</summary>
        public List<ResourceDto> Resources { get; set; }

        /// <summary>
        /// Allowed vessel types (string form of the VesselType Name value object).
        /// </summary>
        public List<VesselTypeDto> AllowedVesselTypes { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="DockDto"/> class.
        /// </summary>
        /// <param name="id"></param>
        /// <param name="name"></param>
        /// <param name="lengthM"></param>
        /// <param name="depthM"></param>
        /// <param name="maxDraftM"></param>
        /// <param name="location"></param>
        /// <param name="availability"></param>
        /// <param name="unavailability"></param>
        /// <param name="resources"></param>
        /// <param name="allowedVesselTypes"></param>
        public DockDto(
            string id,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location,
            AvailabilityType availability,
            UnavailabilityWindowDto? unavailability,
            List<ResourceDto> resources,
            List<VesselTypeDto> allowedVesselTypes)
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
