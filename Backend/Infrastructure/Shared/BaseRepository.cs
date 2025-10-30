using APBA_PortManagementAPI.Backend.Domain.Shared;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Shared
{
    /// <summary>
    /// Generic base repository implementing standard CRUD operations for aggregate roots.
    /// </summary>
    /// <typeparam name="TEntity">The aggregate root entity type.</typeparam>
    /// <typeparam name="TEntityId">The strongly-typed identifier type for the entity.</typeparam>
    /// <remarks>
    /// This base repository provides reusable, asynchronous data access methods for all
    /// aggregate roots that follow the Domain-Driven Design (DDD) pattern.
    /// It uses Entity Framework Core under the hood to interact with the database.
    /// </remarks>
    public class BaseRepository<TEntity, TEntityId> : IRepository<TEntity, TEntityId>
        where TEntity : class, IAggregateRoot<TEntityId>
        where TEntityId : EntityId
    {
        /// <summary>
        /// The underlying Entity Framework <see cref="DbSet{TEntity}"/> used for data access.
        /// </summary>
        private readonly DbSet<TEntity> _objs;
        
        private readonly DbContext _context;

        /// <summary>
        /// Initializes a new instance of the <see cref="BaseRepository{TEntity, TEntityId}"/> class.
        /// </summary>
        /// <param name="objs">The <see cref="DbSet{TEntity}"/> representing the entity collection.</param>
        /// <exception cref="ArgumentNullException">Thrown when <paramref name="objs"/> is null.</exception>
        protected BaseRepository(DbSet<TEntity> objs)
        {
            _context = objs.GetService<ICurrentDbContext>().Context;
            _objs = objs ?? throw new ArgumentNullException(nameof(objs));
        }

        /// <summary>
        /// Retrieves all entities asynchronously.
        /// </summary>
        /// <returns>
        /// A task representing the asynchronous operation.  
        /// The task result contains a list of all <typeparamref name="TEntity"/> instances.
        /// </returns>
        public async Task<List<TEntity>> GetAllAsync()
        {
            return await _objs.ToListAsync();
        }

        /// <summary>
        /// Retrieves a single entity by its strongly-typed identifier.
        /// </summary>
        /// <param name="id">The entity’s unique identifier.</param>
        /// <returns>
        /// A task representing the asynchronous operation.  
        /// The task result contains the entity if found, otherwise <c>null</c>.
        /// </returns>
        public Task<TEntity?> GetByIdAsync(TEntityId id)
            => _objs.FirstOrDefaultAsync(e => e.Id.Equals(id));

        /// <summary>
        /// Retrieves multiple entities matching a list of identifiers.
        /// </summary>
        /// <param name="ids">The list of entity identifiers to match.</param>
        /// <returns>
        /// A task representing the asynchronous operation.  
        /// The task result contains all matching <typeparamref name="TEntity"/> instances.
        /// </returns>
        public async Task<List<TEntity>> GetByIdsAsync(List<TEntityId> ids)
        {
            return await _objs
                .Where(x => ids.Contains(x.Id))
                .ToListAsync();
        }

        /// <summary>
        /// Adds a new entity to the persistence context asynchronously.
        /// </summary>
        /// <param name="obj">The entity to be added.</param>
        /// <returns>
        /// A task representing the asynchronous operation.  
        /// The task result contains the added entity.
        /// </returns>
        /// <remarks>
        /// The entity is tracked by the DbContext after being added,  
        /// but changes are not committed to the database until <c>SaveChangesAsync()</c> is called.
        /// </remarks>
        public async Task<TEntity> AddAsync(TEntity obj)
        {
            var ret = await _objs.AddAsync(obj);
            await _context.SaveChangesAsync();
            return ret.Entity;
        }

        /// <summary>
        /// Removes an entity from the persistence context.
        /// </summary>
        /// <param name="obj">The entity to remove.</param>
        /// <remarks>
        /// The entity will be marked for deletion.  
        /// To persist the change, <c>SaveChangesAsync()</c> must be called on the DbContext.
        /// </remarks>
        public void Remove(TEntity obj)
        {
            _objs.Remove(obj);
        }
        
        /// <summary>
        /// Attaches an entity to the context for tracking.
        /// </summary>
        /// <param name="entity">The entity to attach.</param>
        public void Attach(TEntity entity) => _context.Attach(entity);
    }
}