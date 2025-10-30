using APBA_PortManagementAPI.Backend.Domain.Docks;
using APBA_PortManagementAPI.Backend.Domain.Enums;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits
{
    /// <summary>
    /// Defines the contract for a repository that manages <see cref="VesselVisit"/> aggregates.
    /// </summary>
    /// <remarks>
    /// This repository is responsible for data access and persistence operations
    /// related to vessel visits, including retrieval, creation, and batch lookups.
    /// The repository follows the standard <see cref="IRepository{TAggregate, TId}"/> pattern,
    /// ensuring domain-driven consistency and transactional safety through a Unit of Work.
    /// </remarks>
    public interface IVesselVisitRepository : IRepository<VesselVisit, StringId<VesselVisit>>
    {
        /// <summary>
        /// Retrieves all vessel visits available in the repository.
        /// </summary>
        /// <returns>
        /// A task representing the asynchronous operation, containing
        /// a list of all <see cref="VesselVisit"/> entities.
        /// </returns>
        new Task<List<VesselVisit>> GetAllAsync();

        /// <summary>
        /// Retrieves a specific vessel visit by its unique identifier.
        /// </summary>
        /// <param name="id">
        /// The <see cref="StringId{VesselVisit}"/> representing the vessel visit identifier.
        /// </param>
        /// <returns>
        /// A task representing the asynchronous operation, returning the matching
        /// <see cref="VesselVisit"/> entity if found; otherwise <c>null</c>.
        /// </returns>
        new Task<VesselVisit?> GetByIdAsync(StringId<VesselVisit> id);

        /// <summary>
        /// Retrieves multiple vessel visits that match the given list of identifiers.
        /// </summary>
        /// <param name="ids">
        /// A collection of <see cref="StringId{VesselVisit}"/> values identifying the visits to fetch.
        /// </param>
        /// <returns>
        /// A task representing the asynchronous operation, returning the list of
        /// <see cref="VesselVisit"/> entities matching the specified IDs.
        /// </returns>
        new Task<List<VesselVisit>> GetByIdsAsync(List<StringId<VesselVisit>> ids);

        /// <summary>
        /// Adds a new vessel visit to the repository.
        /// </summary>
        /// <param name="vesselVisit">
        /// The <see cref="VesselVisit"/> entity to persist.
        /// </param>
        /// <returns>
        /// A task representing the asynchronous operation, returning the persisted
        /// <see cref="VesselVisit"/> entity after successful addition.
        /// </returns>
        new Task<VesselVisit> AddAsync(VesselVisit vesselVisit);
        
        /// <summary>
        /// Searches vessel visit records based on the given filters and pagination options.
        /// </summary>
        /// <param name="allowedRepresentativeIds">List of representatives allowed to view the results (by organization scope).</param>
        /// <param name="vesselImo">Optional IMO number of the vessel to filter by.</param>
        /// <param name="status">Optional visit status filter.</param>
        /// <param name="representativeId">Optional specific representative ID filter.</param>
        /// <param name="fromEtaUtc">Optional lower bound for ETA (UTC).</param>
        /// <param name="toEtaUtc">Optional upper bound for ETA (UTC).</param>
        /// <param name="fromEtdUtc">Optional lower bound for ETD (UTC).</param>
        /// <param name="toEtdUtc">Optional upper bound for ETD (UTC).</param>
        /// <param name="skip">Number of records to skip for pagination.</param>
        /// <param name="take">Maximum number of records to return (set to 0 to disable pagination).</param>
        /// <returns>List of <see cref="VesselVisit"/> entities matching the specified criteria.</returns>
        Task<List<VesselVisit>> SearchAsync(IEnumerable<CitizenId> allowedRepresentativeIds, Imo? vesselImo = null,
            Status? status = null, CitizenId? representativeId = null, DateTime? fromEtaUtc = null,
            DateTime? toEtaUtc = null, DateTime? fromEtdUtc = null, DateTime? toEtdUtc = null, int skip = 0, int take = 50);
        
        /// <summary>
        /// Returns all visits that are already <see cref="Status.Approved"/> for the given dock.
        /// </summary>
        Task<List<VesselVisit>> FindApprovedByDockAsync(StringId<Dock> dockId);
    }
}
