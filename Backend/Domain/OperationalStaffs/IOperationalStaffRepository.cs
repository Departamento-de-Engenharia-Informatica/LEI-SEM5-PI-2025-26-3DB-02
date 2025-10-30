namespace APBA_PortManagementAPI.Backend.Domain.OperationalStaffs
{

    /// <summary>
    /// Repository interface for managing OperationalStaff aggregates.
    /// - Supports CRUD operations, including retrieval by ID, listing all, adding, updating, and removing staff.
    /// - Abstraction for persistence layer; implementations may use EF Core, Dapper, or other storage.
    /// </summary>
    public interface IOperationalStaffRepository
    {
        /// <summary>
        /// Retrieves all operational staff members.
        /// </summary>
        /// <returns>List of all OperationalStaff entities.</returns>
        Task<List<OperationalStaff>> GetAllAsync();

        /// <summary>
        /// Retrieves a single operational staff member by their unique mecanographic number.
        /// </summary>
        /// <param name="id">MecanographicNumber of the staff member.</param>
        /// <returns>The OperationalStaff entity, or null if not found.</returns>
        Task<OperationalStaff?> GetByIdAsync(MecanographicNumber id);

        /// <summary>
        /// Adds a new operational staff member to the repository.
        /// </summary>
        /// <param name="staff">The OperationalStaff entity to add.</param>
        Task AddAsync(OperationalStaff staff);

        /// <summary>
        /// Updates an existing operational staff member in the repository.
        /// </summary>
        /// <param name="staff">The OperationalStaff entity with updated information.</param>
        Task UpdateAsync(OperationalStaff staff);

        /// <summary>
        /// Removes an operational staff member from the repository.
        /// Note: For audit/history purposes, usually only soft-deletion or deactivation is performed.
        /// </summary>
        /// <param name="staff">The OperationalStaff entity to remove.</param>
        Task RemoveAsync(OperationalStaff staff);

        /// <summary>
        /// Searches operational staff members by name, status, or qualification.
        /// </summary>
        /// <param name="name">Optional full or partial name to filter.</param>
        /// <param name="active">Optional active status filter.</param>
        /// <param name="qualificationId">Optional filter by qualification ID.</param>
        /// <returns>List of matching OperationalStaff entities.</returns>
        Task<List<OperationalStaff>> SearchAsync(
            string? name = null, bool? active = null, string? qualificationId = null);
        
        /// <summary>
        /// Checks if there is any staff member linked to the given qualification ID.
        /// Returns true if at least one staff has this qualification.
        /// </summary>
        Task<bool> HasAnyQualificationAsync(string qualificationId);
    }

}