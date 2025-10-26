using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.ValueObjects;
using APBA_PortManagementAPI.Domain.VesselTypes;
using APBA_PortManagementAPI.Domain.Resources.Dtos; 
using System.Linq;
using APBA_PortManagementAPI.Domain.Resources;
using APBA_PortManagementAPI.Domain.Vessels;

namespace APBA_PortManagementAPI.Domain.Docks
{
    /// <summary>
    /// Application service for <see cref="Dock"/>: queries, create/update/delete,
    /// and targeted field updates. Persists changes through <see cref="IUnitOfWork"/>.
    /// </summary>
    public class DockService
    {
        private readonly IDockRepository _dockRepository;
        private readonly IVesselTypeRepository _vesselTypeRepository;
        private readonly IResourceRepository _resourceRepository;
        private readonly IUnitOfWork _unitOfWork;

        public DockService(
            IUnitOfWork unitOfWork,
            IDockRepository dockRepository,
            IVesselTypeRepository vesselTypeRepository,
            IResourceRepository resourceRepository)
        {
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _dockRepository = dockRepository ?? throw new ArgumentNullException(nameof(dockRepository));
            _vesselTypeRepository = vesselTypeRepository ?? throw new ArgumentNullException(nameof(vesselTypeRepository));
            _resourceRepository = resourceRepository ?? throw new ArgumentNullException(nameof(resourceRepository));
        }

        // --------- Queries ---------

        public async Task<List<DockDto>> GetAllAsync()
        {
            // Repository already includes Resources + Qualifications + AllowedVesselTypes.
            var docks = await _dockRepository.GetAllAsync();
            return docks.Select(Map).ToList();
        }

        public async Task<DockDto?> GetByIdAsync(StringId<Dock> id)
        {
            var dock = await _dockRepository.GetByIdAsync(id);
            return dock is null ? null : Map(dock);
        }

        public async Task<List<DockDto>> GetByNameAsync(string name)
        {
            var docks = await _dockRepository.GetByNameAsync(name);
            return docks.Select(Map).ToList();
        }

        public async Task<List<DockDto>> GetByVesselTypeAsync(string vesselTypeName)
        {
            var docks = await _dockRepository.GetByVesselTypeIdAsync(new Name(vesselTypeName));
            return docks.Select(Map).ToList();
        }

        public async Task<List<DockDto>> GetByLocationAsync(string terminal, string berth)
        {
            var docks = await _dockRepository.GetByTerminalAndBerthAsync(terminal, berth);
            return docks.Select(Map).ToList();
        }

        // --------- Commands ---------

        public async Task<DockDto> AddAsync(CreatingDockDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var id = new StringId<Dock>(dto.Id);
            var existing = await _dockRepository.GetByIdAsync(id);
            if (existing != null)
                throw new InvalidOperationException($"Dock '{dto.Id}' already exists.");

            var terminal = dto.Location.TerminalName;
            var berth    = dto.Location.BerthCode;

            // Enforce uniqueness per (Terminal, Berth).
            var clashes = await _dockRepository.GetByTerminalAndBerthAsync(terminal, berth);
            if (clashes.Count > 0)
            {
                var takenBy = string.Join(", ", clashes.Select(d => d.Id.AsString()));
                throw new InvalidOperationException(
                    $"There is already a dock at terminal '{terminal}' and berth '{berth}' (existing: {takenBy}).");
            }

            var dock = dto.FromCreatingDto();

            // Resolve and attach allowed vessel types (distinct by ID).
            if (dto.AllowedVesselTypes is not null)
            {
                foreach (var vtDto in dto.AllowedVesselTypes.DistinctBy(x => x.Id.AsString()))
                {
                    var vt = await _vesselTypeRepository.GetByIdAsync(vtDto.Id);
                    if (vt is null)
                        throw new InvalidOperationException($"VesselType '{vtDto.Id.AsString()}' not found.");

                    dock.AddAllowedVesselType(vt);
                }
            }

            // Resolve and attach resources (distinct by ID).
            if (dto.Resources is not null)
            {
                foreach (var rDto in dto.Resources
                             .DistinctBy<ResourceDto, string>(x => x.Id))
                {
                    var resource = await _resourceRepository.GetByIdAsync(new StringId<Resource>(rDto.Id));
                    if (resource is null)
                        throw new InvalidOperationException($"Resource '{rDto.Id}' not found.");

                    dock.AddResource(resource);
                }
            }
            
            await _dockRepository.AddAsync(dock);
            await _unitOfWork.CommitAsync();

            return Map(dock);
        }

        public async Task<DockDto?> UpdateAsync(DockDto dto)
        {
            ArgumentNullException.ThrowIfNull(dto);

            var id = new StringId<Dock>(dto.Id);
            var dock = await _dockRepository.GetByIdAsync(id);
            if (dock is null) return null;

            _dockRepository.Attach(dock);
            await dock.Update(dto, _vesselTypeRepository, _resourceRepository);
            await _unitOfWork.CommitAsync();

            return Map(dock);
        }

        public async Task<DockDto?> DeleteAsync(StringId<Dock> id)
        {
            var dock = await _dockRepository.GetByIdAsync(id);
            if (dock is null) return null;

            _dockRepository.Remove(dock);
            await _unitOfWork.CommitAsync();

            return Map(dock);
        }

        public async Task<DockDto?> UpdateDimensionsAsync(string id, float lengthM, float depthM, float maxDraftM)
        {
            var dock = await _dockRepository.GetByIdAsync(new StringId<Dock>(id));
            if (dock is null) return null;

            _dockRepository.Attach(dock);
            dock.UpdateDimensions(lengthM, depthM, maxDraftM);
            await _unitOfWork.CommitAsync();
            return Map(dock);
        }

        public async Task<DockDto?> UpdateLocationAsync(string id, string terminal, string berth)
        {
            var dock = await _dockRepository.GetByIdAsync(new StringId<Dock>(id));
            if (dock is null) return null;

            _dockRepository.Attach(dock);
            dock.UpdateLocation(new Location(terminal, berth));
            await _unitOfWork.CommitAsync();
            return Map(dock);
        }

        public async Task<DockDto?> SetUnavailabilityAsync(string id, UnavailabilityWindowDto? dto)
        {
            var dock = await _dockRepository.GetByIdAsync(new StringId<Dock>(id));
            if (dock is null) return null;

            dock.SetUnavailabilityWindow(dto?.ToValueObject());
            await _unitOfWork.CommitAsync();
            return Map(dock);
        }

        // --------- Mapping (Dock -> DockDto, including Resources + Qualifications) ---------

        private static DockDto Map(Dock d)
        {
            return new DockDto
            {
                Id = d.Id.AsString(),
                Name = d.Name,
                LengthM = d.LengthM,
                DepthM = d.DepthM,
                MaxDraftM = d.MaxDraftM,
                Location = d.Location,
                Availability = d.Availability,
                Unavailability = d.UnavailabilityWindow is null
                    ? null
                    : new UnavailabilityWindowDto(
                        d.UnavailabilityWindow.Start,
                        d.UnavailabilityWindow.End,
                        d.UnavailabilityWindow.Reason,
                        d.UnavailabilityWindow.Kind),

                Resources = d.Resources.Select(r => new ResourceDto
                {
                    Id = r.Id.AsString(),
                    Name = r.Name.AsString(),
                    Active = r.Active,
                    Availability = r.AvailabilityType.ToString(),
                    ResourceType = r.ResourceType.ToString(),
                    SetupMinutes = r.Setup?.Minutes,
                    SetupDescription = r.Setup?.Description,
                    ContainersPerHour = r.Capacity?.ContainersPerHour,
                    ContainersPerTrip = r.Capacity?.ContainersPerTrip,
                    AvgSpeedKmPerHour = r.Capacity?.AvgSpeedKmPerHour,
                    UnavailStartUtc = r.Unavailability?.Start,
                    UnavailEndUtc = r.Unavailability?.End,
                    UnavailReason = r.Unavailability?.Reason,

                    // Project directly from Resource.Qualifications (id + description).
                    Qualifications = r.Qualifications
                        .Select(q => new SimpleQualificationDto
                        {
                            Id = q.Id.AsString(),
                            Description = q.Description
                        })
                        .ToList()
                }).ToList(),

                AllowedVesselTypes = d.AllowedVesselTypes.Select(vt => new VesselTypeDto(
                    vt.Id,
                    vt.Description,
                    vt.Dimension,
                    vt.MaxCapacity)).ToList()
            };
        }
    }
}
