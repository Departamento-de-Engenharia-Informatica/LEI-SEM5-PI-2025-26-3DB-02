using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.Vessels;
using APBA_PortManagementAPI.Infrastructure.Shared;

namespace APBA_PortManagementAPI.Infrastructure.Vessels
{
    /// <summary>
    /// Repository implementation for managing <see cref="Vessel"/> aggregates.
    /// </summary>
    /// <remarks>
    /// Inherits from <see cref="BaseRepository{TEntity, TEntityId}"/> to provide common
    /// asynchronous CRUD operations using Entity Framework Core.
    /// </remarks>
    public class VesselRepository : BaseRepository<Vessel, Imo>, IVesselRepository
    {
        /// <summary>
        /// Initializes a new instance of the <see cref="VesselRepository"/> class.
        /// </summary>
        /// <param name="context">The application's database context containing the <see cref="Vessel"/> DbSet.</param>
        public VesselRepository(APBA_PortManagementDbContext context)
            : base(context.Vessels)
        {
        }
    }
}