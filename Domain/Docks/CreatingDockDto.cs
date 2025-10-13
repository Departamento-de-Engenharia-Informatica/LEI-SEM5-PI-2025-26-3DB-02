using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Docks
{
    /// <summary>
    /// Write model used to create a new dock (POST).
    /// </summary>
    public class CreatingDockDto
    {
        /// <summary>Dock identifier (StringId&lt;Dock&gt; string).</summary>
        public string Id { get; }

        /// <summary>Dock name – first token.</summary>
        public string NameFirst { get; }

        /// <summary>Dock name – second token.</summary>
        public string NameLast { get; }

        /// <summary>Dock length in meters.</summary>
        public float LengthM { get; }

        /// <summary>Water depth at the berth in meters.</summary>
        public float DepthM { get; }

        /// <summary>Maximum allowed draft in meters.</summary>
        public float MaxDraftM { get; }

        /// <summary>Terminal code/name.</summary>
        public string Terminal { get; }

        /// <summary>Berth code/name.</summary>
        public string Berth { get; }

        /// <summary>Initial availability (defaults to Active if not provided by the API controller).</summary>
        public AvailabilityType Availability { get; }

        /// <summary>Optional planned unavailability window.</summary>
        public UnavailabilityWindowDto? Unavailability { get; }

        /// <summary>Optional resources to register for this dock.</summary>
        public List<string>? Resources { get; }

        /// <summary>
        /// Optional initial allowed vessel types (string form of VesselType Name).
        /// </summary>
        public List<string>? AllowedVesselTypes { get; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingDockDto"/> class.
        /// </summary>
        /// <param name="id">Dock identifier (StringId&lt;Dock&gt; string).</param>
        /// <param name="nameFirst">Dock name – first token.</param>
        /// <param name="nameLast">Dock name – second token.</param>
        /// <param name="lengthM">Dock length in meters.</param>
        /// <param name="depthM">Water depth at the berth in meters.</param>
        /// <param name="maxDraftM">Maximum allowed draft in meters.</param>
        /// <param name="terminal">Terminal code/name.</param>
        /// <param name="berth">Berth code/name.</param>
        /// <param name="availability">Initial availability (defaults to Active if not provided by the API controller).</param>
        /// <param name="unavailability">Optional planned unavailability window.</param>
        /// <param name="resources">Optional resources to register for this dock.</param>
        /// <param name="allowedVesselTypes">Optional initial allowed vessel types (string form of VesselType Name).</param>
        /// <exception cref="ArgumentNullException">Thrown if required string args are null/empty.</exception>
        public CreatingDockDto(
            string id,
            string nameFirst,
            string nameLast,
            float lengthM,
            float depthM,
            float maxDraftM,
            string terminal,
            string berth,
            AvailabilityType availability,
            UnavailabilityWindowDto? unavailability = null,
            List<string>? resources = null,
            List<string>? allowedVesselTypes = null)
        {
            if (string.IsNullOrWhiteSpace(id)) throw new ArgumentNullException(nameof(id));
            if (string.IsNullOrWhiteSpace(nameFirst)) throw new ArgumentNullException(nameof(nameFirst));
            if (string.IsNullOrWhiteSpace(nameLast)) throw new ArgumentNullException(nameof(nameLast));
            if (string.IsNullOrWhiteSpace(terminal)) throw new ArgumentNullException(nameof(terminal));
            if (string.IsNullOrWhiteSpace(berth)) throw new ArgumentNullException(nameof(berth));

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
            Resources = resources;
            AllowedVesselTypes = allowedVesselTypes;
        }
    }
}