using APBA_PortManagementAPI.Backend.Domain.Shared;

namespace APBA_PortManagementAPI.Backend.Infrastructure
{
    /// <summary>
    /// Concrete implementation of the Unit of Work pattern.
    /// 
    /// - Coordinates the work of multiple repositories using a single EF Core DbContext.
    /// - Ensures that all changes are committed as part of one transaction.
    /// - If the commit fails, EF Core will throw an exception and the transaction will be rolled back.
    /// 
    /// Typically registered in the Dependency Injection (DI) container and injected into services.
    /// </summary>
    public class UnitOfWork : IUnitOfWork
    {
        /// <summary>
        /// EF Core database context used to manage transactions and persist data.
        /// </summary>
        private readonly APBA_PortManagementDbContext _context;

        /// <summary>
        /// Creates a new instance of UnitOfWork.
        /// </summary>
        /// <param name="context">The EF Core DbContext used for data persistence.</param>
        public UnitOfWork(APBA_PortManagementDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Commits all pending changes to the database in a single transaction.
        /// 
        /// - If successful, returns the number of affected rows.
        /// - If an error occurs, EF Core throws an exception (and the transaction is rolled back).
        /// </summary>
        /// <returns>The number of state entries written to the database.</returns>
        public async Task<int> CommitAsync()
        {
            return await _context.SaveChangesAsync();
        }
    }
}