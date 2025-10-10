using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.Docks
{
    /// <summary>
    /// Read model that represents a dock as exposed by the API.
    /// </summary>
    public class DockDto
    {
        /// <summary>Dock identifier (StringId&lt;Dock&gt; string).</summary>
        public string Id { get; set; }

        /// <summary>Dock name – first and last tokens (maps to value object Name).</summary>
        public string NameFirst { get; set; }

        /// <summary>Dock name – second token (maps to value object Name).</summary>
        public string NameLast { get; set; }

        /// <summary>Dock length in meters.</summary>
        public float LengthM { get; set; }

        /// <summary>Water depth at the berth in meters.</summary>
        public float DepthM { get; set; }

        /// <summary>Maximum allowed draft in meters.</summary>
        public float MaxDraftM { get; set; }

        /// <summary>Terminal code/name.</summary>
        public string Terminal { get; set; }

        /// <summary>Berth code/name.</summary>
        public string Berth { get; set; }

        /// <summary>Current availability of the dock.</summary>
        public AvailabilityType Availability { get; set; }

        /// <summary>Optional planned unavailability window.</summary>
        public UnavailabilityWindowDto? Unavailability { get; set; }

        /// <summary>Resources available at the dock (e.g., cranes, trucks).</summary>
        public List<ResourceDto> Resources { get; set; }

        /// <summary>
        /// Allowed vessel types (string form of the VesselType Name value object).
        /// </summary>
        public List<string> AllowedVesselTypes { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="DockDto"/> class.
        /// </summary>
        /// <param name="id"></param>
        /// <param name="nameFirst"></param>
        /// <param name="nameLast"></param>
        /// <param name="lengthM"></param>
        /// <param name="depthM"></param>
        /// <param name="maxDraftM"></param>
        /// <param name="terminal"></param>
        /// <param name="berth"></param>
        /// <param name="availability"></param>
        /// <param name="unavailability"></param>
        /// <param name="resources"></param>
        /// <param name="allowedVesselTypes"></param>
        public DockDto(
            string id,
            string nameFirst,
            string nameLast,
            float lengthM,
            float depthM,
            float maxDraftM,
            string terminal,
            string berth,
            AvailabilityType availability,
            UnavailabilityWindowDto? unavailability,
            List<ResourceDto> resources,
            List<string> allowedVesselTypes)
        {
            Id = id;
            NameFirst = nameFirst;
            NameLast = nameLast;
            LengthM = lengthM;
            DepthM = depthM;
            MaxDraftM = maxDraftM;
            Terminal = terminal;
            Berth = berth;
            Availability = availability;
            Unavailability = unavailability;
            Resources = resources ?? new();
            AllowedVesselTypes = allowedVesselTypes ?? new();
        }
    }
}
