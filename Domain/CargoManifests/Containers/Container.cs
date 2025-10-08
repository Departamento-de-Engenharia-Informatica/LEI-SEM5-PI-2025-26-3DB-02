using APBA_PortManagementAPI.Domain.Shared;

namespace APBA_PortManagementAPI.Domain.CargoManifests.Containers
{
    /// <summary>
    /// Represents a **single physical shipping container** that is part of a <see cref="CargoManifest"/>.
    /// 
    /// - Aggregate entity uniquely identified by its <see cref="ContainerId"/> (ISO 6346 standard).
    /// - Stores optional descriptive text (e.g., cargo notes, contents).
    /// - Contains a <see cref="ContainerSpaceStruct"/> value object representing its **exact physical location**
    ///   within a vessel, yard, or terminal (row, bay, and tier).
    /// </summary>
    public sealed class Container : Entity<ContainerId>
    {
        /// <summary>
        /// Optional description of the container contents or purpose.
        /// This is free text and not required (can be null).
        /// </summary>
        public string? Description { get; private set; }

        /// <summary>
        /// Physical **location of the container** in the vessel or yard.
        /// Defined by its row (width), bay (length), and tier (height) coordinates.
        /// </summary>
        public ContainerSpaceStruct Space { get; private set; }

        /// <summary>
        /// Protected constructor for ORM / serialization frameworks.
        /// Initializes the container with a default space at (0,0,0).
        /// </summary>
        protected Container()
        {
            Space = ContainerSpaceStruct.Create(0, 0, 0);
        }

        /// <summary>
        /// Creates a new <see cref="Container"/> entity with validation.
        /// </summary>
        /// <param name="id">Strongly-typed container identifier (ISO 6346)</param>
        /// <param name="description">Optional description text (null or trimmed)</param>
        /// <param name="space">3D location where the container is placed (required)</param>
        /// <exception cref="ArgumentNullException">Thrown if <paramref name="space"/> is null.</exception>
        public Container(ContainerId id, string? description, ContainerSpaceStruct space) : base(id)
        {
            Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();
            Space = space ?? throw new ArgumentNullException(nameof(space));
        }

        /// <summary>
        /// Factory method to create a container directly from a raw string ID.
        /// </summary>
        /// <param name="containerId">ISO 6346 container ID string (e.g., "MSCU6639871")</param>
        /// <param name="description">Optional description</param>
        /// <param name="space">Physical position</param>
        public static Container Create(string containerId, string? description, ContainerSpaceStruct space)
            => new(new ContainerId(containerId), description, space);

        /// <summary>
        /// Updates the container's description.
        /// Passing null or whitespace clears the description.
        /// </summary>
        public void UpdateDescription(string? description)
            => Description = string.IsNullOrWhiteSpace(description) ? null : description.Trim();

        /// <summary>
        /// Updates the physical location of the container.
        /// </summary>
        /// <param name="newSpace">New 3D space coordinates</param>
        /// <exception cref="ArgumentNullException">Thrown if <paramref name="newSpace"/> is null.</exception>
        public void UpdateSpace(ContainerSpaceStruct newSpace)
            => Space = newSpace ?? throw new ArgumentNullException(nameof(newSpace));

        /// <summary>
        /// Returns a human-readable representation of the container and its location.
        /// </summary>
        public override string ToString()
            => $"{Id.AsString()} - {Description ?? "(no description)"} @ {Space}";
    }
}