using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ShippingAgent.AggRoot;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Vessels
{
    /// <summary>
    /// Defines the contract for accessing and managing <see cref="Vessel"/> entities.
    /// </summary>
    /// <remarks>
    /// This repository abstracts data access for vessels, providing asynchronous methods 
    /// for retrieving, listing, and adding vessels to the underlying data store.
    /// </remarks>
    public interface IVesselRepository : IRepository<Vessel, Imo>
    {
        /// <summary>
        /// Retrieves a vessel by its unique IMO identifier.
        /// </summary>
        /// <param name="id">The IMO number representing the vessel’s unique identity.</param>
        /// <returns>
        /// A <see cref="Vessel"/> instance if found; otherwise, <c>null</c>.
        /// </returns>
        Task<Vessel?> GetByIdAsync(Imo id);

        /// <summary>
        /// Retrieves all registered vessels from the repository.
        /// </summary>
        /// <returns>
        /// A list containing all <see cref="Vessel"/> entities.
        /// </returns>
        Task<List<Vessel>> GetAllAsync();

        /// <summary>
        /// Adds a new vessel to the repository asynchronously.
        /// </summary>
        /// <param name="vessel">The <see cref="Vessel"/> entity to add.</param>
        /// <returns>
        /// The newly added <see cref="Vessel"/> entity, including any database-generated values.
        /// </returns>
        Task<Vessel> AddAsync(Vessel vessel);

        Task<List<Vessel>> GetByVesselTypeAsync(VesselType vesselType);
        Task<Vessel> GetByOperatorAsync(Name operatorName);
        Task<Vessel> GetByNameAsync(Name name);
        Task<Vessel?> GetByOrganizationIdAsync(TaxNumber orgId);
    }
}