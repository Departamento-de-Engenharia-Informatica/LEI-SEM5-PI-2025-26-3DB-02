using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.VesselTypes
{
    /// <summary>
    /// Data Transfer Object (DTO) representing a vessel type.
    /// </summary>
    /// <remarks>
    /// Used to transfer vessel type data between the domain and application layers.
    /// It includes descriptive, dimensional, and capacity-related information.
    /// </remarks>
    public class VesselTypeDto
    {
        /// <summary>Aggregate identifier (vessel type name).</summary>
        public Name Id { get; private set; }

        /// <summary>Human-readable description of this vessel type.</summary>
        public string Description { get; private set; }

        /// <summary>Physical dimensions of this vessel type.</summary>
        public VesselDimension Dimension { get; private set; }

        /// <summary>Maximum container capacity (in TEUs).</summary>
        public TeuCapacity MaxCapacity { get; private set; }

        /// <summary>
        /// Creates a new VesselType with validation.
        /// </summary>
        public VesselTypeDto(Name id, string description, VesselDimension dimension, TeuCapacity maxCapacity)
        {
            Id = id ;
            Description = description;
            Dimension = dimension;
            MaxCapacity = maxCapacity;
        }
    }
}