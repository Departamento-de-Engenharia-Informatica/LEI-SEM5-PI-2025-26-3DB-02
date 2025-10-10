namespace APBA_PortManagementAPI.Domain.VesselTypes
{
    /// <summary>
    /// Data Transfer Object (DTO) used when creating a new vessel type.
    /// </summary>
    /// <remarks>
    /// Represents the data required to define a vessel type, 
    /// including its name, dimensions, description, and capacity.
    /// </remarks>
    public class CreatingVesselTypeDto
    {
        /// <summary>
        /// The first part of the vessel type’s name (e.g., "Container").
        /// </summary>
        public string FirstName { get; }

        /// <summary>
        /// The second part of the vessel type’s name (e.g., "Ship").
        /// </summary>
        public string LastName { get; }

        /// <summary>
        /// Descriptive text for the vessel type (e.g., “Used for transporting containers.”).
        /// </summary>
        public string Description { get; }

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
        /// The vessel type’s maximum capacity in TEUs (Twenty-foot Equivalent Units).
        /// </summary>
        public int MaxCapacity { get; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingVesselTypeDto"/> class.
        /// </summary>
        /// <param name="firstName">The first part of the vessel type name.</param>
        /// <param name="lastName">The second part of the vessel type name.</param>
        /// <param name="description">A brief description of the vessel type.</param>
        /// <param name="length">The vessel type’s length in meters.</param>
        /// <param name="width">The vessel type’s width in meters.</param>
        /// <param name="height">The vessel type’s height in meters.</param>
        /// <param name="maxCapacity">The maximum container capacity in TEUs.</param>
        /// <exception cref="ArgumentNullException">
        /// Thrown if <paramref name="firstName"/> or <paramref name="lastName"/> is null or whitespace.
        /// </exception>
        public CreatingVesselTypeDto(string firstName, string lastName, string description, 
            float length, float width, float height, int maxCapacity)
        {
            if (string.IsNullOrWhiteSpace(firstName))
                throw new ArgumentNullException(nameof(firstName), "First name cannot be null or empty.");
            if (string.IsNullOrWhiteSpace(lastName))
                throw new ArgumentNullException(nameof(lastName), "Last name cannot be null or empty.");

            FirstName = firstName;
            LastName = lastName;
            Description = description;
            Length = length;
            Width = width;
            Height = height;
            MaxCapacity = maxCapacity;
        }
    }
}