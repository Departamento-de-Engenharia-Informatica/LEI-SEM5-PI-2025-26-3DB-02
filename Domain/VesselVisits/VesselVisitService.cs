using APBA_PortManagementAPI.Domain.Docks;
using APBA_PortManagementAPI.Domain.Shared;
using APBA_PortManagementAPI.Domain.VesselVisits.Dtos;

namespace APBA_PortManagementAPI.Domain.VesselVisits
{
    /// <summary>
    /// Application service for managing <see cref="VesselVisit"/> aggregates.
    /// Coordinates repository access, unit of work, and DTO mapping.
    /// </summary>
    public class VesselVisitService
    {
        private readonly IVesselVisitRepository _repository;
        private readonly IUnitOfWork _unitOfWork;

        /// <summary>
        /// Initializes a new instance of the <see cref="VesselVisitService"/> class.
        /// </summary>
        /// <param name="unitOfWork">Unit of Work used to commit transactions.</param>
        /// <param name="repository">Repository for vessel visit aggregates.</param>
        public VesselVisitService(IUnitOfWork unitOfWork, IVesselVisitRepository repository)
        {
            _unitOfWork = unitOfWork;
            _repository = repository;
        }

        /// <summary>
        /// Retrieves all vessel visits and maps them to DTOs.
        /// </summary>
        /// <returns>List of <see cref="VesselVisitDto"/>.</returns>
        public async Task<List<VesselVisitDto>> GetAllAsync()
            => (await _repository.GetAllAsync()).ToDtoList();

        /// <summary>
        /// Retrieves a vessel visit by ID and maps it to a DTO.
        /// </summary>
        /// <param name="id">Strong-typed visit identifier.</param>
        /// <returns>The DTO if found; otherwise, <c>null</c>.</returns>
        public async Task<VesselVisitDto?> GetByIdAsync(StringId<VesselVisit> id)
            => (await _repository.GetByIdAsync(id))?.ToDto();

        /// <summary>
        /// Creates a new vessel visit from a DTO and persists it.
        /// </summary>
        /// <param name="dto">Input data for creating a vessel visit.</param>
        /// <returns>The created <see cref="VesselVisitDto"/>.</returns>
        public async Task<VesselVisitDto> AddAsync(CreatingVesselVisitDto dto)
        {
            var visit = dto.FromCreatingDto();

            await _repository.AddAsync(visit);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Deletes a vessel visit by string ID.
        /// </summary>
        /// <param name="id">Visit ID as string.</param>
        /// <returns>The deleted visit as DTO if it existed; otherwise, <c>null</c>.</returns>
        public async Task<VesselVisitDto?> DeleteAsync(string id)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            _repository.Remove(visit);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Submits a vessel visit for approval.
        /// </summary>
        /// <param name="id">Visit ID as string.</param>
        /// <returns>The updated visit as DTO if found; otherwise, <c>null</c>.</returns>
        public async Task<VesselVisitDto?> SubmitAsync(string id)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            visit.Submit();
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Approves a vessel visit and assigns a dock.
        /// </summary>
        /// <param name="id">Visit ID as string.</param>
        /// <param name="dockId">Dock ID to assign.</param>
        /// <returns>The updated visit as DTO if found; otherwise, <c>null</c>.</returns>
        public async Task<VesselVisitDto?> ApproveAsync(string id, string dockId)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            visit.Approve(new StringId<Dock>(dockId));
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Rejects a vessel visit with a justification.
        /// </summary>
        /// <param name="id">Visit ID as string.</param>
        /// <param name="justification">Reason for rejection.</param>
        /// <returns>The updated visit as DTO if found; otherwise, <c>null</c>.</returns>
        public async Task<VesselVisitDto?> RejectAsync(string id, string justification)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            visit.Reject(justification);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }

        /// <summary>
        /// Cancels a vessel visit with an optional reason.
        /// </summary>
        /// <param name="id">Visit ID as string.</param>
        /// <param name="reason">Optional reason for cancellation.</param>
        /// <returns>The updated visit as DTO if found; otherwise, <c>null</c>.</returns>
        public async Task<VesselVisitDto?> CancelAsync(string id, string? reason)
        {
            var visit = await _repository.GetByIdAsync(new StringId<VesselVisit>(id));
            if (visit is null) return null;

            visit.Cancel(reason);
            await _unitOfWork.CommitAsync();

            return visit.ToDto();
        }
    }
}