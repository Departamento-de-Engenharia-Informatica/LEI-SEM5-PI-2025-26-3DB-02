using APBA_PortManagementAPI.Backend.Domain.Shared;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Shared
{
    /// <summary>
    /// Generic value converter for mapping strongly-typed <see cref="EntityId"/> objects
    /// to and from their string representations in the database.
    /// </summary>
    /// <typeparam name="TTypedIdValue">The specific <see cref="EntityId"/> type being converted.</typeparam>
    /// <remarks>
    /// This converter enables Entity Framework Core to persist and retrieve custom identifier
    /// value objects (e.g., <c>Name</c>, <c>StringId&lt;T&gt;</c>, <c>IMO</c>) as strings.
    /// </remarks>
    public class EntityIdValueConverter<TTypedIdValue> : ValueConverter<TTypedIdValue, string>
        where TTypedIdValue : EntityId
    {
        /// <summary>
        /// Initializes a new instance of the <see cref="EntityIdValueConverter{TTypedIdValue}"/> class.
        /// </summary>
        /// <param name="mappingHints">
        /// Optional EF Core <see cref="ConverterMappingHints"/> that can specify additional metadata (e.g., precision or length).
        /// </param>
        public EntityIdValueConverter(ConverterMappingHints mappingHints = null)
            : base(
                id => id.EntityID,                      // Convert EntityId → string (for database storage)
                value => Create(value),              // Convert string → EntityId (when reading from database)
                mappingHints)
        {
        }

        /// <summary>
        /// Creates a new instance of the strongly-typed <see cref="EntityId"/> using reflection.
        /// </summary>
        /// <param name="id">The string value read from the database.</param>
        /// <returns>A new instance of the target <typeparamref name="TTypedIdValue"/>.</returns>
        private static TTypedIdValue Create(string id)
            => Activator.CreateInstance(typeof(TTypedIdValue), id) as TTypedIdValue;
    }
}