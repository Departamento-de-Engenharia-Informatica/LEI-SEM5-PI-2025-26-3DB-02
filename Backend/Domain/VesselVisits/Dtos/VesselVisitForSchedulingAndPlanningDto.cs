namespace APBA_PortManagementAPI.Backend.Domain.VesselVisits.Dtos
{
    /// <summary>
    /// Lightweight projection for scheduling/Prolog consumption.
    /// Times in UTC; durations in minutes.
    /// </summary>
    public sealed record VesselVisitForSchedulingAndPlanningDto(
        string Id,
        string VesselId,
        DateTime Eta,
        DateTime Etd,
        int? UnloadingMinutes,
        int? LoadingMinutes,
        string? AssignedDockId
    );
}