using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Infrastructure.Shared;

namespace APBA_PortManagementAPI.Infrastructure.VesselTypes
{
    /// <summary>
    /// Repository implementation for managing <see cref="VesselType"/> aggregates.
    /// </summary>
    /// <remarks>
    /// Inherits from <see cref="BaseRepository{TEntity, TEntityId}"/> to provide 
    /// standard asynchronous CRUD operations using Entity Framework Core.
    /// </remarks>
    public class VesselTypeRepository : BaseRepository<VesselType, Name>, IVesselTypeRepository
    {
        /// <summary>
        /// Initializes a new instance of the <see cref="VesselTypeRepository"/> class.
        /// </summary>
        /// <param name="context">The application's database context containing the <see cref="VesselType"/> DbSet.</param>
        public VesselTypeRepository(APBA_PortManagementDbContext context)
            : base(context.VesselTypes)
        {
        }
    }
}