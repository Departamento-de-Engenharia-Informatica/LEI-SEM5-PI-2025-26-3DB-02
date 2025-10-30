namespace APBA_PortManagementAPI.Backend.Domain.Shared
{
    /// <summary>
    /// Unit of Work pattern interface.
    /// 
    /// This interface is responsible for coordinating the work of multiple 
    /// repositories under a single transaction boundary. 
    /// 
    /// It ensures that either:
    /// - All changes are persisted successfully (commit), or
    /// - None of them are saved (rollback on failure).
    /// 
    /// Typically implemented by the infrastructure layer (e.g., EF Core DbContext).
    /// </summary>
    public interface IUnitOfWork
    {
        /// <summary>
        /// Saves all pending changes in the current transaction to the database.
        /// 
        /// Should be called after completing one or more operations that need to be persisted together.
        /// </summary>
        /// <returns>
        /// A <see cref="Task{TResult}"/> that represents the asynchronous operation.
        /// The result is the number of state entries written to the database.
        /// </returns>
        Task<int> CommitAsync();
    }
}