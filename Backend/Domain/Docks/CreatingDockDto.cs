using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;
using APBA_PortManagementAPI.Backend.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Backend.Domain.Docks
{
    /// <summary>
    /// Write model used to create a new dock (POST).
    /// </summary>
    public class CreatingDockDto
    {
        /// <summary>Dock identifier (StringId&lt;Dock&gt; string).</summary>
        public string Id { get; }

        /// <summary>Dock name – first token.</summary>
        public Name Name { get; }

        /// <summary>Dock length in meters.</summary>
        public float LengthM { get; }

        /// <summary>Water depth at the berth in meters.</summary>
        public float DepthM { get; }

        /// <summary>Maximum allowed draft in meters.</summary>
        public float MaxDraftM { get; }

        /// <summary>Terminal or berth code/name.</summary>
        public Location Location { get; }

        /// <summary>Initial availability (defaults to Active if not provided by the API controller).</summary>
        public AvailabilityType Availability { get; }

        /// <summary>Optional planned unavailability window.</summary>
        public UnavailabilityWindowDto? Unavailability { get; }

        /// <summary>Optional resources to register for this dock.</summary>
        public List<ResourceDto>? Resources { get; set; }

        /// <summary>
        /// Optional initial allowed vessel types (string form of VesselType Name).
        /// </summary>
        public List<VesselTypeDto>? AllowedVesselTypes { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingDockDto"/> class.
        /// </summary>
        /// <param name="id">Dock identifier (StringId&lt;Dock&gt; string).</param>
        /// <param name="name">Dock name – first token.</param>
        /// <param name="lengthM">Dock length in meters.</param>
        /// <param name="depthM">Water depth at the berth in meters.</param>
        /// <param name="maxDraftM">Maximum allowed draft in meters.</param>
        /// <param name="location">Location of the Dock.</param>
        /// <param name="availability">Initial availability (defaults to Active if not provided by the API controller).</param>
        /// <param name="unavailability">Optional planned unavailability window.</param>
        /// <param name="resources">Optional resources to register for this dock.</param>
        /// <param name="allowedVesselTypes">Optional initial allowed vessel types (string form of VesselType Name).</param>
        /// <exception cref="ArgumentNullException">Thrown if required string args are null/empty.</exception>
        public CreatingDockDto(
            string id,
            Name name,
            float lengthM,
            float depthM,
            float maxDraftM,
            Location location,
            AvailabilityType availability,
            UnavailabilityWindowDto? unavailability = null,
            List<ResourceDto>? resources = null,
            List<VesselTypeDto>? allowedVesselTypes = null)
        {
            if (string.IsNullOrWhiteSpace(id)) throw new ArgumentNullException(nameof(id));

            Id = id;
            Name = name;
            LengthM = lengthM;
            DepthM = depthM;
            MaxDraftM = maxDraftM;
            Location = location;
            Availability = availability;
            Unavailability = unavailability;
            Resources = resources;
            AllowedVesselTypes = allowedVesselTypes;
        }
    }
}