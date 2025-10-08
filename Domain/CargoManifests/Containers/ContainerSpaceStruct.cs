using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.CargoManifests.Containers
{
    /// <summary>
    /// Represents the **physical position of a container** within a vessel or yard.
    /// - Value Object (immutable, equality by value)
    /// - Defined by three coordinates: Row, Bay, and Tier.
    /// - Each container has exactly one location in the 3D grid.
    /// </summary>
    public sealed class ContainerSpaceStruct : ValueObject
    {
        /// <summary>
        /// The **row** (horizontal position from port to starboard).
        /// Identifies the transversal location across the width of the vessel or yard.
        /// </summary>
        public float Row { get; }

        /// <summary>
        /// The **bay** (longitudinal position from bow to stern).
        /// Identifies the position along the length of the vessel.
        /// </summary>
        public float Bay { get; }

        /// <summary>
        /// The **tier** (vertical position).
        /// Identifies the stacking level (deck height) where the container is placed.
        /// </summary>
        public float Tier { get; }

        /// <summary>
        /// Protected constructor for ORM / serialization.
        /// </summary>
        protected ContainerSpaceStruct() { }

        /// <summary>
        /// Creates a new value object representing a container's 3D location.
        /// </summary>
        /// <param name="row">Row coordinate (>= 0)</param>
        /// <param name="bay">Bay coordinate (>= 0)</param>
        /// <param name="tier">Tier coordinate (>= 0)</param>
        /// <exception cref="ArgumentException">Thrown if any coordinate is negative.</exception>
        public ContainerSpaceStruct(float row, float bay, float tier)
        {
            if (row < 0) throw new ArgumentException("Row position must be >= 0.", nameof(row));
            if (bay < 0) throw new ArgumentException("Bay position must be >= 0.", nameof(bay));
            if (tier < 0) throw new ArgumentException("Tier position must be >= 0.", nameof(tier));

            Row = row;
            Bay = bay;
            Tier = tier;
        }

        /// <summary>
        /// Factory method for more readable construction.
        /// </summary>
        public static ContainerSpaceStruct Create(float row, float bay, float tier)
            => new(row, bay, tier);

        /// <summary>
        /// Value object equality is based on row, bay, and tier.
        /// </summary>
        protected override IEnumerable<object?> GetEqualityComponents()
        {
            yield return Row;
            yield return Bay;
            yield return Tier;
        }

        /// <summary>
        /// Human-readable representation of the container position.
        /// </summary>
        public override string ToString() => $"Row={Row}, Bay={Bay}, Tier={Tier}";
    }
}
