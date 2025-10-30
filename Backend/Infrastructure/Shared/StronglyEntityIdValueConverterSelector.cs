using System.Collections.Concurrent;
using APBA_PortManagementAPI.Backend.Domain.Shared;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace APBA_PortManagementAPI.Backend.Infrastructure.Shared
{
    /// <summary>
    /// Custom EF Core <see cref="ValueConverterSelector"/> that automatically registers
    /// converters for strongly-typed <see cref="EntityId"/> value objects.
    /// </summary>
    /// <remarks>
    /// Based on the pattern from Andrew Lock’s article:
    /// https://andrewlock.net/strongly-typed-ids-in-ef-core-using-strongly-typed-entity-ids-to-avoid-primitive-obsession-part-4/
    ///
    /// This selector ensures that all domain IDs implementing <see cref="EntityId"/>
    /// are automatically converted to <see cref="string"/> when stored in the database,
    /// and back into their strongly-typed equivalents when retrieved.
    /// </remarks>
    public class StronglyEntityIdValueConverterSelector : ValueConverterSelector
    {
        /// <summary>
        /// Cache of created converters, to avoid repeated reflection-based construction.
        /// </summary>
        private readonly ConcurrentDictionary<(Type ModelClrType, Type ProviderClrType), ValueConverterInfo> _converters
            = new();

        /// <summary>
        /// Initializes a new instance of the <see cref="StronglyEntityIdValueConverterSelector"/> class.
        /// </summary>
        /// <param name="dependencies">Dependencies required by the EF Core <see cref="ValueConverterSelector"/>.</param>
        public StronglyEntityIdValueConverterSelector(ValueConverterSelectorDependencies dependencies)
            : base(dependencies)
        {
        }

        /// <summary>
        /// Selects and provides the appropriate value converters for a given model and provider type.
        /// </summary>
        /// <param name="modelClrType">The model CLR type (e.g., <see cref="EntityId"/>).</param>
        /// <param name="providerClrType">The provider type (e.g., <see cref="string"/> in the database).</param>
        /// <returns>
        /// A collection of <see cref="ValueConverterInfo"/> instances, including custom converters for <see cref="EntityId"/> types.
        /// </returns>
        public override IEnumerable<ValueConverterInfo> Select(Type modelClrType, Type providerClrType = null)
        {
            // Return the base converters first (default EF Core behavior)
            var baseConverters = base.Select(modelClrType, providerClrType);
            foreach (var converter in baseConverters)
            {
                yield return converter;
            }

            // Unwrap nullable types for both model and provider
            var underlyingModelType = UnwrapNullableType(modelClrType);
            var underlyingProviderType = UnwrapNullableType(providerClrType);

            // Apply only if provider is string or unspecified
            if (underlyingProviderType is null || underlyingProviderType == typeof(string))
            {
                var isTypedIdValue = typeof(EntityId).IsAssignableFrom(underlyingModelType);
                if (isTypedIdValue)
                {
                    // Create converter dynamically using reflection
                    var converterType = typeof(EntityIdValueConverter<>).MakeGenericType(underlyingModelType);

                    yield return _converters.GetOrAdd((underlyingModelType, typeof(string)), _ =>
                    {
                        return new ValueConverterInfo(
                            modelClrType: modelClrType,
                            providerClrType: typeof(string),
                            factory: valueConverterInfo =>
                                (ValueConverter)Activator.CreateInstance(converterType, valueConverterInfo.MappingHints));
                    });
                }
            }
        }

        /// <summary>
        /// Helper method to unwrap nullable types (e.g., <c>int?</c> → <c>int</c>).
        /// </summary>
        /// <param name="type">The type to unwrap.</param>
        /// <returns>The underlying type if nullable, otherwise the original type.</returns>
        private static Type UnwrapNullableType(Type type)
        {
            if (type is null)
                return null;

            return Nullable.GetUnderlyingType(type) ?? type;
        }
    }
}