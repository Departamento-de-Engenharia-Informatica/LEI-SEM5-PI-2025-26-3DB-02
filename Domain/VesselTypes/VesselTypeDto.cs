using APBA_PortManagementAPI.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Domain.VesselTypes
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
        /// <summary>
        /// The first part of the vessel type’s name (e.g., "Container").
        /// </summary>
        public string FirstName { get; set; }

        /// <summary>
        /// The second part of the vessel type’s name (e.g., "Ship").
        /// </summary>
        public string LastName { get; set; }

        /// <summary>
        /// The string representation of the vessel type’s unique identifier (<see cref="Name"/>).
        /// </summary>
        public string Id { get; set; }

        /// <summary>
        /// A brief description of the vessel type (e.g., “Used for transporting containers.”).
        /// </summary>
        public string Description { get; set; }

        /// <summary>
        /// The vessel type’s length in meters.
        /// </summary>
        public float Length { get; }

        /// <summary>
        /// The vessel type’s width in meters.
        /// </summary>
        public float Width { get; }

        /// <summary>
        /// The vessel type’s height in meters.
        /// </summary>
        public float Height { get; }

        /// <summary>
        /// The maximum container capacity (in TEUs — Twenty-foot Equivalent Units).
        /// </summary>
        public float MaxCapacity { get; set; }

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselTypeDto"/> class.
        /// </summary>
        /// <param name="firstName">The first part of the vessel type name.</param>
        /// <param name="lastName">The second part of the vessel type name.</param>
        /// <param name="id">The string representation of the vessel type’s identifier.</param>
        /// <param name="description">The textual description of the vessel type.</param>
        /// <param name="length">The vessel type length in meters.</param>
        /// <param name="width">The vessel type width in meters.</param>
        /// <param name="height">The vessel type height in meters.</param>
        /// <param name="maxCapacity">The maximum container capacity in TEUs.</param>
        public VesselTypeDto(string firstName, string lastName, string id, string description, float length, float width, float height, float maxCapacity)
        {
            FirstName = firstName;
            LastName = lastName;
            Id = id;
            Description = description;
            Length = length;
            Width = width;
            Height = height;
            MaxCapacity = maxCapacity;
        }
    }
}