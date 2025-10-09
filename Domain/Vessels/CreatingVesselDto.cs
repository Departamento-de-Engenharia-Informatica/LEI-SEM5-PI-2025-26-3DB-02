using APBA_PortManagementAPI.Domain.VesselTypes;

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
        /// <summary>
        /// The vessel’s IMO number (International Maritime Organization identifier).
        /// Must be a valid 7-digit number with a correct check digit.
        /// </summary>
        public int Imo { get; }

        /// <summary>
        /// The first part of the vessel's name.
        /// </summary>
        public string FirstName { get; }

        /// <summary>
        /// The second part of the vessel's name (e.g., a suffix or continuation).
        /// </summary>
        public string LastName { get; }

        /// <summary>
        /// A descriptive text about the vessel (e.g., year built, flag, or characteristics).
        /// </summary>
        public string Description { get; }

        /// <summary>
        /// The type or classification of the vessel (e.g., Container Ship, Tanker).
        /// </summary>
        public CreatingVesselTypeDto VesselType { get; }

        /// <summary>
        /// Initializes a new instance of the <see cref="CreatingVesselDto"/> class.
        /// </summary>
        /// <param name="imo">The vessel's IMO number (7-digit identifier).</param>
        /// <param name="firstName">The first part of the vessel's name.</param>
        /// <param name="lastName">The second part of the vessel's name.</param>
        /// <param name="description">Descriptive text about the vessel.</param>
        /// <param name="vesselType">The type of vessel being created.</param>
        public CreatingVesselDto(int imo, string firstName, string lastName, string description, CreatingVesselTypeDto vesselType)
        {
            Imo = imo;
            FirstName = firstName;
            LastName = lastName;
            Description = description;
            VesselType = vesselType;
        }
    }
}