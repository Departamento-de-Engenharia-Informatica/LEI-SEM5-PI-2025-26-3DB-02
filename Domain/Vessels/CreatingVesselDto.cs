using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using Newtonsoft.Json;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Data Transfer Object (DTO) used when creating a new vessel.
    /// </summary>
    /// <remarks>
    /// This class represents the input data required to register a new vessel in the system.
    /// It includes identification (IMO number), vessel name, description, and type information.
    /// </remarks>
    public class CreatingVesselDto
    {
        /// <summary>Aggregate identifier (IMO number).</summary>
        public Imo Id { get; private set; }

        /// <summary>Official vessel name (e.g., "Ever Given").</summary>
        public Name Name { get; private set; }

        /// <summary>Human-readable description.</summary>
        public string Description { get; private set; }

        /// <summary>Vessel classification/type (e.g., Container Ship).</summary>
        public VesselType VesselType { get; private set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingVesselDto"/> class.
        /// </summary>
        /// <param name="imo">The vessel's IMO number (7-digit identifier).</param>
        /// <param name="firstName">The first part of the vessel's name.</param>
        /// <param name="lastName">The second part of the vessel's name.</param>
        /// <param name="description">Descriptive text about the vessel.</param>
        /// <param name="vesselType">The type of vessel being created.</param>
        public CreatingVesselDto(Imo id, Name name, string description, VesselType vesselType)
        {
            Id = id;
            Name = name;
            Description = description;
            VesselType = vesselType;
        }
    }
}