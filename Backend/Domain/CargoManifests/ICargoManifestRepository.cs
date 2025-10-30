namespace APBA_PortManagementAPI.Backend.Domain.CargoManifests
{
    /// <summary>
    /// Defines the contract for a repository responsible for managing 
    /// <see cref="CargoManifest"/> entities in the persistence layer.
    /// </summary>
    /// <remarks>
    /// This interface follows the Repository pattern, providing an abstraction
    /// between the domain layer and the data access layer. It allows the domain
    /// model to remain persistence-agnostic.
    /// 
    /// Implementations of this interface should handle CRUD operations and any 
    /// domain-specific queries related to cargo manifests.
    /// </remarks>
    public interface ICargoManifestRepository
    { }
}