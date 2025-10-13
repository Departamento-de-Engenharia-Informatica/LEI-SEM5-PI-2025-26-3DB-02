using APBA_PortManagementAPI.Domain.Enums;
using APBA_PortManagementAPI.Domain.Resources;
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
        public DockService(IUnitOfWork unitOfWork, IDockRepository dockRepository, IVesselTypeRepository vesselTypeRepository)
        {
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _dockRepository = dockRepository ?? throw new ArgumentNullException(nameof(dockRepository));
            _vesselTypeRepository = vesselTypeRepository ?? throw new ArgumentNullException(nameof(vesselTypeRepository));
        }

        /// <summary>
        /// Returns all docks.
        /// </summary>
        public async Task<List<DockDto>> GetAllAsync()
        {
            var list = await _dockRepository.GetAllAsync();
            return list.ConvertAll(ToDto);
        }

        /// <summary>
        /// Finds a dock by its ID.
        /// </summary>
        public async Task<DockDto?> GetByIdAsync(StringId<Dock> id)
        {
            var dock = await _dockRepository.GetByIdAsync(id);
            return dock is null ? null : ToDto(dock);
        }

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

            var name = new Name(dto.NameFirst, dto.NameLast);
            var location = new Location(dto.Terminal, dto.Berth);

            var dock = new Dock(
                id: id,
                name: name,
                lengthM: dto.LengthM,
                depthM: dto.DepthM,
                maxDraftM: dto.MaxDraftM,
                location: location,
                availability: dto.Availability
            );

            if (dto.Unavailability is not null)
            {
                var uw = dto.Unavailability.ToValueObject();
                dock.SetUnavailabilityWindow(uw);
            }

            if (dto.AllowedVesselTypes is not null)
            {
                foreach (var vtId in dto.AllowedVesselTypes.Distinct())
                {
                    var vt = await _vesselTypeRepository.GetByIdAsync(new Name(vtId));
                    if (vt is null)
                        throw new InvalidOperationException($"VesselType '{vtId}' not found.");

                    dock.AddAllowedVesselType(vt);
                }
            }

            /*
            if (dto.Resources are not null)
                   foreach (var resourceId in dto.Resources.Distinct())
                {
                    var resource = await _resourceRepository.GetByIdAsync(new Name(resourceId));
                    if (resource is null)
                        throw new InvalidOperationException($"Resource '{resourceId}' not found.");

                    dock.AddResource(resource);
                }
            */
            
            await _dockRepository.AddAsync(dock);
            await _unitOfWork.CommitAsync();

            return ToDto(dock);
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

            dock.UpdateName(new Name(dto.NameFirst, dto.NameLast));
            dock.UpdateDimensions(dto.LengthM, dto.DepthM, dto.MaxDraftM);
            dock.UpdateLocation(new Location(dto.Terminal, dto.Berth));

            if (dto.Availability == AvailabilityType.Active)
            {
                dock.SetUnavailabilityWindow(null);
            }
            else if (dto.Unavailability is not null)
            {
                var uw = dto.Unavailability.ToValueObject();
                dock.SetUnavailabilityWindow(uw);
            }

            await _unitOfWork.CommitAsync();
            return ToDto(dock);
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
            return ToDto(dock);
        }
        
        /// <summary>
        /// Retrieves docks whose name contains the specified text (case-insensitive).
        /// </summary>
        public async Task<List<DockDto>> GetByNameAsync(string name)
        {
            var docks = await _dockRepository.GetByNameAsync(name);
            return docks.Select(ToDto).ToList();
        }

        /// <summary>
        /// Retrieves docks that can accommodate vessels of the specified type.
        /// </summary>
        public async Task<List<DockDto>> GetByVesselTypeAsync(string vesselTypeName)
        {
            var docks = await _dockRepository.GetByVesselTypeIdAsync(new Name(vesselTypeName));
            return docks.Select(ToDto).ToList();
        }

        /// <summary>
        /// Retrieves docks by terminal and optionally by berth.
        /// </summary>
        public async Task<List<DockDto>> GetByLocationAsync(string terminal, string berth)
        {
            var docks = await _dockRepository.GetByTerminalAndBerthAsync(terminal, berth);
            return docks.Select(ToDto).ToList();
        }

        /// <summary>
        /// Updates only the dock dimensions.
        /// </summary>
        public async Task<DockDto?> UpdateDimensionsAsync(string id, float lengthM, float depthM, float maxDraftM)
        {
            var dockId = new StringId<Dock>(id);
            var dock = await _dockRepository.GetByIdAsync(dockId);
            if (dock is null) return null;

            dock.UpdateDimensions(lengthM, depthM, maxDraftM);
            await _unitOfWork.CommitAsync();
            return ToDto(dock);
        }

        /// <summary>
        /// Updates only the dock location.
        /// </summary>
        public async Task<DockDto?> UpdateLocationAsync(string id, string terminal, string berth)
        {
            var dockId = new StringId<Dock>(id);
            var dock = await _dockRepository.GetByIdAsync(dockId);
            if (dock is null) return null;

            dock.UpdateLocation(new Location(terminal, berth));
            await _unitOfWork.CommitAsync();
            return ToDto(dock);
        }

        /// <summary>
        /// Sets or clears the unavailability window.
        /// </summary>
        public async Task<DockDto?> SetUnavailabilityAsync(string id, UnavailabilityWindowDto? dto)
        {
            var dockId = new StringId<Dock>(id);
            var dock = await _dockRepository.GetByIdAsync(dockId);
            if (dock is null) return null;

            if (dto is null)
            {
                dock.SetUnavailabilityWindow(null);
            }
            else
            {
                var uw = dto.ToValueObject();
                dock.SetUnavailabilityWindow(uw);
            }

            await _unitOfWork.CommitAsync();
            return ToDto(dock);
        }

        /// <summary>
        /// Converts a Dock domain object to a DockDto.
        /// </summary>
        private static DockDto ToDto(Dock d)
        {
            return new DockDto(
                id: d.Id.AsString(),
                nameFirst: d.Name.FirstName,
                nameLast: d.Name.LastName,
                lengthM: d.LengthM,
                depthM: d.DepthM,
                maxDraftM: d.MaxDraftM,
                terminal: d.Location.TerminalName,
                berth: d.Location.BerthCode,
                availability: d.Availability,
                unavailability: d.UnavailabilityWindow is null
                    ? null
                    : new UnavailabilityWindowDto(
                        d.UnavailabilityWindow.Start,
                        d.UnavailabilityWindow.End,
                        d.UnavailabilityWindow.Reason,
                        d.UnavailabilityWindow.Kind),
                resources: new List<ResourceDto>(),
                allowedVesselTypes: new List<string>()
            );
        }
    }
}