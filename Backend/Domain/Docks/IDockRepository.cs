using APBA_PortManagementAPI.Backend.Domain.Shared;
using APBA_PortManagementAPI.Backend.Domain.ValueObjects;

namespace APBA_PortManagementAPI.Backend.Domain.Docks
{
    /// <summary>
    /// Repository interface for accessing and managing Dock aggregates.
    /// </summary>
    public interface IDockRepository : IRepository<Dock, StringId<Dock>>
    {
        /// <summary>
        /// Retrieves all docks asynchronously.
        /// </summary>
        new Task<List<Dock>> GetAllAsync();

        /// <summary>
        /// Retrieves a dock by its strongly-typed ID.
        /// </summary>
        new Task<Dock?> GetByIdAsync(StringId<Dock> id);

        /// <summary>
        /// Retrieves a set of docks by their IDs.
        /// </summary>
        new Task<List<Dock>> GetByIdsAsync(List<StringId<Dock>> ids);
        
        /// <summary>
        /// Retrieves docks whose name contains the specified text (case-insensitive).
        /// </summary>
        Task<List<Dock>> GetByNameAsync(string name); 
        
        /// <summary>
        /// Retrieves docks that can accommodate vessels of the specified type.
        /// </summary>
        Task<List<Dock>> GetByVesselTypeIdAsync(Name vesselTypeId);
        
        /// <summary>
        /// Retrieves docks located at the specified terminal and berth.
        /// </summary>
        Task<List<Dock>> GetByTerminalAndBerthAsync(string terminal, string berth);

        /// <summary>
        /// Adds a new dock to the repository.
        /// </summary>
        new Task<Dock> AddAsync(Dock dock);

        /// <summary>
        /// Retrieves a dock by his ID.
        /// </summary>
        Task<Dock> GetDockIdAsync(StringId<Dock> dockId);
    }
}