using System.Text.Json.Serialization;
using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Newtonsoft.Json;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Data Transfer Object (DTO) used when creating a new vessel.
    /// </summary>
    /// <remarks>
    /// Represents the input data required to register a new vessel, including IMO, name, description,
    /// vessel type, priority (as int), and operator.
    /// </remarks>
    public class CreatingVesselDto
    {
        /// <summary>Aggregate identifier (IMO number).</summary>
        public Imo Id { get; set; }

        /// <summary>Official vessel name (e.g., "Ever Given").</summary>
        public Name Name { get; set; }

        /// <summary>Human-readable description.</summary>
        public string Description { get; set; }

        /// <summary>Vessel classification/type (e.g., Container Ship).</summary>
        public VesselType VesselType { get; set; }

        /// <summary>Operational priority level as integer.</summary>
        public VesselPriority Priority { get; set; }
    
        /// <summary>Current operator of the vessel (value object).</summary>
        public Name Operator { get; set; }
    
        // Parameterless constructor for JSON deserialization
        //public CreatingVesselDto() { }
    
        /// <summary>
        /// Creates a new vessel DTO with all required data.
        /// </summary>
        public CreatingVesselDto(Imo id, Name name, string description, VesselType vesselType, VesselPriority priority, Name @operator)
        {
            Id = id;
            Name = name;
            Description = description;
            VesselType = vesselType;
            Priority = priority;
            Operator = @operator;
        }
    }
}