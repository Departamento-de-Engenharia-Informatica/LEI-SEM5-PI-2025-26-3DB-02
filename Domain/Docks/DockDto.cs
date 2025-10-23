using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources.Dtos;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Docks
{
    /// <summary>Read model that represents a dock as exposed by the API.</summary>
    public class DockDto
    {
        public string Id { get; set; } = default!;
        public Name Name { get; set; } = default!;
        public float LengthM { get; set; }
        public float DepthM { get; set; }
        public float MaxDraftM { get; set; }
        public Location Location { get; set; } = default!;
        public AvailabilityType Availability { get; set; }
        public UnavailabilityWindowDto? Unavailability { get; set; }

        public List<ResourceDto> Resources { get; set; } = new();
        public List<VesselTypeDto> AllowedVesselTypes { get; set; } = new();

        /// <summary>Parameterless ctor required by model binding (PUT).</summary>
        public DockDto() { }

        /// <summary>Convenience ctor for manual mapping.</summary>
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