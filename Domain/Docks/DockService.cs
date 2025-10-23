using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;

namespace APBA_PortManagementAPI.Domain.Docks
{
    /// <summary>
    /// Service that manages dock creation, updates, and retrieval.
    /// Coordinates repository and ensures consistency.
    /// </summary>
    public class DockService
    {
        private readonly IDockRepository _dockRepository;
        private readonly IVesselTypeRepository _vesselTypeRepository;
        private readonly IUnitOfWork _unitOfWork;

        /// <summary>
        /// Initializes a new instance of the <see cref="dockRepository"/> class.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work for transactional commits.</param>
        /// <param name="dockRepository">Repository for managing <see cref="Dock"/> entities.</param>
        /// <param name="vesselTypeRepository">Repository for managing <see cref="VesselType"/> entities.</param>
        /// <exception cref="ArgumentNullException">Thrown if any dependency is null.</exception>
        public DockService(IUnitOfWork unitOfWork, IDockRepository dockRepository,
            IVesselTypeRepository vesselTypeRepository)
        {
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _dockRepository = dockRepository ?? throw new ArgumentNullException(nameof(dockRepository));
            _vesselTypeRepository =
                vesselTypeRepository ?? throw new ArgumentNullException(nameof(vesselTypeRepository));
        }

        /// <summary>
        /// Returns all docks.
        /// </summary>
        public async Task<List<DockDto>> GetAllAsync()
            => (await _dockRepository.GetAllAsync()).ToDtoList();

        /// <summary>
        /// Finds a dock by its ID.
        /// </summary>
        public async Task<DockDto?> GetByIdAsync(StringId<Dock> id)
            => (await _dockRepository.GetByIdAsync(id))?.ToDto();

        /// <summary>
        /// Adds a new dock.
        /// </summary>
        public async Task<DockDto> AddAsync(CreatingDockDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var id = new StringId<Dock>(dto.Id);
            var existing = await _dockRepository.GetByIdAsync(id);
            if (existing != null)
                throw new InvalidOperationException($"Dock '{dto.Id}' already exists.");

            var terminal = dto.Location.TerminalName;
            var berth    = dto.Location.BerthCode;

            var clashes = await _dockRepository.GetByTerminalAndBerthAsync(terminal, berth);
            if (clashes.Count > 0)
            {
                var takenBy = string.Join(", ", clashes.Select(d => d.Id.AsString()));
                throw new InvalidOperationException(
                    $"There is already a dock at terminal '{terminal}' and berth '{berth}' (existing: {takenBy}).");
            }
            
            var dock = dto.FromCreatingDto();

            if (dto.AllowedVesselTypes is not null)
            {
                foreach (var vtId in dto.AllowedVesselTypes.Distinct())
                {
                    var vesselTypeName = vtId.Id;
                    var vt = await _vesselTypeRepository.GetByIdAsync(vesselTypeName);
                    if (vt is null)
                        throw new InvalidOperationException($"VesselType '{vtId.Id}' not found.");

                    dock.AddAllowedVesselType(vt);
                }
            }

            /*
            if (dto.Resources are not null)
                   foreach (var resourceId in dto.Resources.Distinct())
                {
                    var resource = resourceId.Id;
                    var result = await _resourceRepository.GetByIdAsync(resource);
                    if (result is null)
                        throw new InvalidOperationException($"Resource '{resourceId}' not found.");

                    dock.AddResource(resource);
                }
            */

            await _dockRepository.AddAsync(dock);
            await _unitOfWork.CommitAsync();

            return dock.ToDto();
        }

        /// <summary>
        /// Updates an existing dock.
        /// </summary>
        public async Task<DockDto?> UpdateAsync(DockDto dto)
        {
            var id = new StringId<Dock>(dto.Id);
            var dock = await _dockRepository.GetByIdAsync(id);
            if (dock is null) return null;
            
            _dockRepository.Attach(dock);
            await dock.Update(dto, _vesselTypeRepository);
            await _unitOfWork.CommitAsync();

            return dock.ToDto();
        }

        /// <summary>
        /// Deletes a dock by its ID.
        /// </summary>
        public async Task<DockDto?> DeleteAsync(StringId<Dock> id)
        {
            var dock = await _dockRepository.GetByIdAsync(id);
            if (dock is null) return null;

            _dockRepository.Remove(dock);
            await _unitOfWork.CommitAsync();

            return dock.ToDto();
        }

        /// <summary>
        /// Retrieves docks whose name contains the specified text (case-insensitive).
        /// </summary>
        public async Task<List<DockDto>> GetByNameAsync(string name)
            => (await _dockRepository.GetByNameAsync(name)).ToDtoList();

        /// <summary>
        /// Retrieves docks that can accommodate vessels of the specified type.
        /// </summary>
        public async Task<List<DockDto>> GetByVesselTypeAsync(string vesselTypeName)
            => (await _dockRepository.GetByVesselTypeIdAsync(new Name(vesselTypeName))).ToDtoList();

        /// <summary>
        /// Retrieves docks by terminal and optionally by berth.
        /// </summary>
        public async Task<List<DockDto>> GetByLocationAsync(string terminal, string berth)
            => (await _dockRepository.GetByTerminalAndBerthAsync(terminal, berth)).ToDtoList();

        /// <summary>
        /// Updates only the dock dimensions.
        /// </summary>
        public async Task<DockDto?> UpdateDimensionsAsync(string id, float lengthM, float depthM, float maxDraftM)
        {
            var dock = await _dockRepository.GetByIdAsync(new StringId<Dock>(id));
            if (dock is null) return null;

            _dockRepository.Attach(dock);
            dock.UpdateDimensions(lengthM, depthM, maxDraftM);
            await _unitOfWork.CommitAsync();
            return dock.ToDto();
        }

        /// <summary>
        /// Updates only the dock location.
        /// </summary>
        public async Task<DockDto?> UpdateLocationAsync(string id, string terminal, string berth)
        {
            var dock = await _dockRepository.GetByIdAsync(new StringId<Dock>(id));
            if (dock is null) return null;

            _dockRepository.Attach(dock);
            dock.UpdateLocation(new Location(terminal, berth));
            await _unitOfWork.CommitAsync();
            return dock.ToDto();
        }

        /// <summary>
        /// Sets or clears the unavailability window.
        /// </summary>
        public async Task<DockDto?> SetUnavailabilityAsync(string id, UnavailabilityWindowDto? dto)
        {
            var dock = await _dockRepository.GetByIdAsync(new StringId<Dock>(id));
            if (dock is null) return null;

            dock.SetUnavailabilityWindow(dto?.ToValueObject());
            await _unitOfWork.CommitAsync();
            return dock.ToDto();
        }
    }
}