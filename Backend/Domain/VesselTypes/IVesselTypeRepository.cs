using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.VesselTypes
{
    /// <summary>
    /// Defines the contract for accessing and managing <see cref="VesselType"/> entities.
    /// </summary>
    /// <remarks>
    /// This repository provides asynchronous operations for retrieving, listing, 
    /// and adding vessel types in the system.
    /// </remarks>
    public interface IVesselTypeRepository : IRepository<VesselType, Name>
    {
        /// <summary>
        /// Retrieves all vessel types from the repository.
        /// </summary>
        /// <returns>
        /// A list of all <see cref="VesselType"/> entities.
        /// </returns>
        new Task<List<VesselType>> GetAllAsync();

        /// <summary>
        /// Retrieves a specific vessel type by its unique name identifier.
        /// </summary>
        /// <param name="id">The vessel type’s unique <see cref="Name"/> identifier.</param>
        /// <returns>
        /// A <see cref="VesselType"/> instance if found; otherwise, <c>null</c>.
        /// </returns>
        new Task<VesselType?> GetByIdAsync(Name id);

        /// <summary>
        /// Retrieves a specific vessel type by its description.
        /// </summary>
        /// <param name="description">The description of the vessel type to search for.</param>
        /// <returns>
        /// A <see cref="VesselType"/> instance if found; otherwise, <c>null</c>.
        /// </returns>
        new Task<VesselType?> GetByDescriptionAsync(string description);

        /// <summary>
        /// Adds a new vessel type to the repository asynchronously.
        /// </summary>
        /// <param name="vesselType">The <see cref="VesselType"/> entity to add.</param>
        /// <returns>
        /// The added <see cref="VesselType"/> entity.
        /// </returns>
        new Task<VesselType> AddAsync(VesselType vesselType);
    }
}